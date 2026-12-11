export const getServerStatus = async () => ({ status: 'running', resources: { memory_usage: '0%', cpu_usage: '0%', disk_usage: '0%' }, server_id: process.env.PTERODACTYL_SERVER_ID || '' });
export const restartServerViaPterodactyl = async () => ({ restarted: true });
