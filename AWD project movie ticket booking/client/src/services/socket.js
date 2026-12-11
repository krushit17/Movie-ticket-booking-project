import { io } from 'socket.io-client';

let socketInstance = null;

export function getSocket() {
    if (!socketInstance) {
        socketInstance = io({
            path: '/socket.io',
            transports: ['websocket', 'polling']
        });
    }
    return socketInstance;
}

export function getTabHolderId() {
    const key = 'kruzx_tab_holder_id';
    let id = sessionStorage.getItem(key);
    if (!id) {
        id = (crypto?.randomUUID ? crypto.randomUUID() : `guest_${Math.random().toString(36).slice(2, 11)}`);
        sessionStorage.setItem(key, id);
    }
    return id;
}
