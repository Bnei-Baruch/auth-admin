export const AUTH_API = process.env.REACT_APP_AUTH_API_BACKEND;
export const LOGIN_API = process.env.REACT_APP_LOGIN_API_BACKEND;
export const KC_URL = process.env.REACT_APP_KC_URL;
export const API_URL = process.env.REACT_APP_API_URL;
export const PENDING_ID = "c42addf9-5ef6-474c-b5ef-ccc07179c97e";
export const IGNORED_ID = "4111c55c-1931-4ca1-9f6f-127963d40dcd";
export const VERIFY_ID = "96a32920-5f34-4678-b8e3-ea26f4143558";
export const NEWUSERS_ID = "85092f0c-19f7-4963-8a27-adf2fae47dc0";
export const GUESTS_ID = "e1617f1a-ab58-4981-b087-9b997726b821";

export const CLIENTS = {
    "galaxy": {name: "Arvut", count: 0, icon: "users"},
    "wf-admin": {name: "WorkFlow", count: 0, icon: "cogs"},
    "membership_pay": {name: "Payment", count: 0, icon: "credit card outline"},
    "kmedia-public": {name: "KM Desktop", count: 0, icon: "boxes"},
    "kmedia-mobile": {name: "KM Mobile", count: 0, icon: "mobile"},
    "crm": {name: "CV", count: 0, icon: "table"},
    // "sviva-tova": {name: "Sviva Tova", count: 0, icon: "globe"},
}

export const lang_options = [
    { key: 'he', value: 'he', flag: 'il', text: 'Hebrew' },
    { key: 'ru', value: 'ru', flag: 'ru', text: 'Russian' },
    { key: 'en', value: 'en', flag: 'us', text: 'English' },
    { key: 'es', value: 'es', flag: 'es', text: 'Spanish' },
];

export const mem_status_options = [
    { key: 'active', value: 'active', text: 'Active' },
    { key: 'inactive', value: 'inactive', text: 'Inactive' },
    { key: 'grant', value: 'grant', text: 'Grant' },
    { key: 'manual', value: 'manual', text: 'Manual' },
];
