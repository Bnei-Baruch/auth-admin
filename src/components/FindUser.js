import React, { Component } from 'react';
import {Container, Segment, Table, Icon, Menu, Input, Button, Select, Header, Grid, Message} from "semantic-ui-react";
import {getAuthData, getVhData} from "../shared/tools";
import {AUTH_API, LOGIN_API} from "../shared/env";

const v = (<Icon color='green' name='checkmark'/>);
const x = (<Icon color='red' name='close'/>);

const formatTime = (t) => t ? new Date(t).toUTCString() : "-";

const formatValue = (val) => {
    if(val === true) return v;
    if(val === false) return x;
    if(val === null || val === undefined || val === "") return "-";
    if(typeof val === "object") return JSON.stringify(val);
    return String(val);
};

class FindUser extends Component {

    state = {
        search: "email",
        input: "",
        loading: false,
        not_found: false,
        kc_user: null,
        kc_info: null,
        login_info: null,
        vh_info: null,
    };

    searchUser = () => {
        const {search, input} = this.state;
        const value = input.trim();
        if(!value) return;
        this.setState({loading: true, not_found: false, kc_user: null, kc_info: null, login_info: null, vh_info: null});
        let handled = false;
        getAuthData(`${AUTH_API}/find?${search}=${encodeURIComponent(value)}`, (kc_user) => {
            handled = true;
            if(!kc_user?.id) {
                this.setState({loading: false, not_found: true});
                return;
            }
            this.setState({kc_user, loading: false});
            this.loadUserInfo(kc_user.id);
        }).then(() => {
            // getAuthData swallows network/parse errors - make sure spinner stops
            if(!handled) this.setState({loading: false, not_found: true});
        });
    };

    loadUserInfo = (id) => {
        // Keycloak: groups, roles, social, credentials
        getAuthData(`${AUTH_API}/user/${id}`, (kc_info) => {
            this.setState({kc_info: kc_info || {}});
        });
        // Login DB: last login per client
        getAuthData(`${LOGIN_API}/users/kv?user_id=${id}`, (data) => {
            const login_info = Array.isArray(data) ? (data[0] || {}) : (data || {});
            this.setState({login_info});
        });
        // kli.one: membership profile
        getVhData(`profile/v1/profile/${id}/short`, (vh_info) => {
            this.setState({vh_info: Array.isArray(vh_info) ? {} : (vh_info || {})});
        });
    };

    renderKeycloak = () => {
        const {kc_user, kc_info} = this.state;
        const {id, username, firstName, lastName, email, emailVerified, enabled, createdTimestamp} = kc_user;
        const {groups, roles, social, credentials} = kc_info || {};

        const gxy_user = !!roles?.find(r => r.name === "gxy_user");
        const idp = social?.length ? social.map(s => s.identityProvider).join(" | ") : x;
        const crd = credentials?.length ? credentials.map(c => c.type).join(" | ") : x;
        const grp = groups?.length ? groups.map(g => g.name).join(" | ") : "-";
        const rls = roles?.length ? roles.map(r => r.name).join(", ") : "-";

        const rows = [
            ["User ID", id],
            ["Username", username],
            ["Email", email],
            ["Email Verified", emailVerified ? v : x],
            ["First Name", firstName],
            ["Last Name", lastName],
            ["Enabled", enabled === undefined ? "-" : (enabled ? v : x)],
            ["Reg Time", formatTime(createdTimestamp)],
            ["Social ID", kc_info ? idp : "..."],
            ["Sec Group", kc_info ? grp : "..."],
            ["Gxy User", kc_info ? (gxy_user ? v : x) : "..."],
            ["Credentials", kc_info ? crd : "..."],
            ["Roles", kc_info ? rls : "..."],
        ];

        return this.renderTable("Keycloak", "address card", rows, !kc_info);
    };

    renderLogin = () => {
        const {login_info} = this.state;
        const {logins, time} = login_info || {};

        const rows = [
            ["Last Login", formatTime(time)],
            ...Object.keys(logins || {})
                .sort((a, b) => (logins[b]?.time || 0) - (logins[a]?.time || 0))
                .map(k => {
                    const t = logins[k]?.time;
                    return [<span><Icon name='key' /> {k}</span>, t ? <span>{v} {formatTime(t)}</span> : x];
                }),
        ];

        return this.renderTable("Login", "chain", rows, !login_info);
    };

    renderMembership = () => {
        const {vh_info} = this.state;
        const info = vh_info || {};
        const rows = [
            ["Membership", info.active ? v : x],
            ...Object.keys(info).filter(k => k !== "active").map(k => [k, formatValue(info[k])]),
        ];

        return this.renderTable("kli.one", "credit card outline", rows, !vh_info);
    };

    renderTable = (title, icon, rows, loading) => (
        <Segment raised loading={loading}>
            <Header as='h4' dividing><Icon name={icon} />{title}</Header>
            <Table compact='very' definition celled unstackable>
                <Table.Body>
                    {rows.map(([label, value], i) => (
                        <Table.Row key={i}>
                            <Table.Cell width={5}>{label}</Table.Cell>
                            <Table.Cell style={{wordBreak: "break-all"}}>{value === undefined || value === null || value === "" ? "-" : value}</Table.Cell>
                        </Table.Row>
                    ))}
                </Table.Body>
            </Table>
        </Segment>
    );

    render() {
        const {search, input, loading, not_found, kc_user} = this.state;

        const options = [
            { key: 'email', text: 'MAIL', value: 'email' },
            { key: 'id', text: 'ID', value: 'id' },
        ];

        return (
            <Container fluid >
                <Menu size='large' secondary>
                    <Menu.Item>
                        <Input type='text' placeholder='Search..' action value={input}
                               onChange={(e, { value }) => this.setState({input: value})}
                               onKeyDown={(e) => e.key === 'Enter' && this.searchUser()}>
                            <input />
                            <Select compact options={options} value={search}
                                    onChange={(e, { value }) => this.setState({search: value})}/>
                            <Button type='submit' color='blue' disabled={!input.trim()} loading={loading}
                                    onClick={this.searchUser}>Search</Button>
                        </Input>
                    </Menu.Item>
                </Menu>
                <Segment className="group_list" raised loading={loading}>
                    {not_found && <Message warning>User not found</Message>}
                    {!kc_user && !not_found && <Message info>Search user by email or ID</Message>}
                    {kc_user &&
                        <Grid stackable columns={3}>
                            <Grid.Column>{this.renderKeycloak()}</Grid.Column>
                            <Grid.Column>{this.renderLogin()}</Grid.Column>
                            <Grid.Column>{this.renderMembership()}</Grid.Column>
                        </Grid>
                    }
                </Segment>
            </Container>
        );
    }
}

export default FindUser;
