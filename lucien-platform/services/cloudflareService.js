export const addDNSRecord = async (domain, type, name, value) => ({ success: true, record: { domain, type, name, value, id: 'dns-' + Date.now() } });
export const verifyDomain = async (domain) => ({ verified: Math.random() > 0.5, domain, status: Math.random() > 0.5 ? 'verified' : 'pending' });
