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
        search: "name",
        input: "",
        loading: false,
        not_found: false,
        kc_user: null,
        kc_info: null,
        login_info: null,
        vh_info: null,
        results: [],
        results_loading: false,
    };

    search_timer = null;
    search_seq = 0;

    componentWillUnmount() {
        clearTimeout(this.search_timer);
    };

    onInputChange = (value) => {
        this.setState({input: value});
        if(this.state.search !== "name") return;
        clearTimeout(this.search_timer);
        this.search_timer = setTimeout(() => this.liveSearch(value), 300);
    };

    onSearchTypeChange = (search) => {
        clearTimeout(this.search_timer);
        this.search_seq++;
        this.setState({search, results: [], results_loading: false, not_found: false});
    };

    // Keycloak search by first/last name, username or email substring
    liveSearch = (value, autoSelect = false) => {
        const q = value.trim();
        const seq = ++this.search_seq;
        if(q.length < 2) {
            this.setState({results: [], results_loading: false, not_found: false});
            return;
        }
        this.setState({results_loading: true, not_found: false, kc_user: null});
        let handled = false;
        getAuthData(`${AUTH_API}/search?search=${encodeURIComponent(q)}&max=50`, (data) => {
            handled = true;
            if(seq !== this.search_seq) return; // stale response
            const results = Array.isArray(data) ? data : [];
            this.setState({results, results_loading: false, not_found: !results.length});
            if(autoSelect && results.length === 1) this.selectResult(results[0]);
        }).then(() => {
            if(!handled && seq === this.search_seq) this.setState({results: [], results_loading: false, not_found: true});
        });
    };

    selectResult = (kc_user) => {
        this.setState({kc_user, kc_info: null, login_info: null, vh_info: null, not_found: false});
        this.loadUserInfo(kc_user.id);
    };

    searchUser = () => {
        const {search, input} = this.state;
        const value = input.trim();
        if(!value) return;
        if(search === "name") {
            clearTimeout(this.search_timer);
            this.liveSearch(value, true);
            return;
        }
        this.setState({loading: true, not_found: false, kc_user: null, kc_info: null, login_info: null, vh_info: null, results: []});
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
        this.current_id = id;
        // ignore responses for a user that is no longer selected
        const isCurrent = () => this.current_id === id;
        // Keycloak: groups, roles, social, credentials
        getAuthData(`${AUTH_API}/user/${id}`, (kc_info) => {
            if(isCurrent()) this.setState({kc_info: kc_info || {}});
        });
        // Login DB: last login per client
        getAuthData(`${LOGIN_API}/users/kv?user_id=${id}`, (data) => {
            const login_info = Array.isArray(data) ? (data[0] || {}) : (data || {});
            if(isCurrent()) this.setState({login_info});
        });
        // kli.one: membership profile
        getVhData(`profile/v1/profile/${id}/short`, (vh_info) => {
            if(isCurrent()) this.setState({vh_info: Array.isArray(vh_info) ? {} : (vh_info || {})});
        });
    };

    renderResults = () => {
        const {results} = this.state;
        return (
            <Table selectable compact='very' celled unstackable>
                <Table.Header>
                    <Table.Row>
                        <Table.HeaderCell>Name</Table.HeaderCell>
                        <Table.HeaderCell>Email</Table.HeaderCell>
                        <Table.HeaderCell>Reg Time</Table.HeaderCell>
                    </Table.Row>
                </Table.Header>
                <Table.Body>
                    {results.map(user => {
                        const {id, firstName, lastName, email, emailVerified, createdTimestamp} = user;
                        return (
                            <Table.Row key={id} style={{cursor: "pointer"}} onClick={() => this.selectResult(user)}>
                                <Table.Cell>{[firstName, lastName].filter(Boolean).join(" ") || "-"}</Table.Cell>
                                <Table.Cell><Icon name={emailVerified ? 'checkmark' : 'close'} color={emailVerified ? 'green' : 'red'} /> {email || "-"}</Table.Cell>
                                <Table.Cell>{formatTime(createdTimestamp)}</Table.Cell>
                            </Table.Row>
                        );
                    })}
                </Table.Body>
            </Table>
        );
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
        const {search, input, loading, not_found, kc_user, results, results_loading} = this.state;

        const options = [
            { key: 'name', text: 'NAME', value: 'name' },
            { key: 'email', text: 'MAIL', value: 'email' },
            { key: 'id', text: 'ID', value: 'id' },
        ];
        const hint = search === "name" ? "Type at least 2 characters of name or email" : "Search user by email or ID";

        return (
            <Container fluid >
                <Menu size='large' secondary>
                    <Menu.Item>
                        <Input type='text' placeholder='Search..' action value={input}
                               onChange={(e, { value }) => this.onInputChange(value)}
                               onKeyDown={(e) => e.key === 'Enter' && this.searchUser()}>
                            <input />
                            <Select compact options={options} value={search}
                                    onChange={(e, { value }) => this.onSearchTypeChange(value)}/>
                            <Button type='submit' color='blue' disabled={!input.trim()} loading={loading || results_loading}
                                    onClick={this.searchUser}>Search</Button>
                        </Input>
                    </Menu.Item>
                </Menu>
                <Segment className="group_list" raised loading={loading || results_loading}>
                    {not_found && <Message warning>User not found</Message>}
                    {!kc_user && !not_found && !results.length && <Message info>{hint}</Message>}
                    {!kc_user && results.length > 0 && this.renderResults()}
                    {kc_user && results.length > 0 &&
                        <Button basic size='small' icon='arrow left' style={{marginBottom: "1em"}}
                                content={`Back to results (${results.length})`}
                                onClick={() => { this.current_id = null; this.setState({kc_user: null}); }} />
                    }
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
