// The demo business Sapa answers for. Swap this file to re-skin the agent
// for any small business: a warung, clinic, salon, repair shop, clinic...
export const BUSINESS = {
  name: 'Warung Sapa',
  tagline: 'a neighborhood Indonesian kitchen',
  timezone: 'Asia/Jakarta',
  hours: { open: '08:00', close: '21:00', days: 'every day' },
  languages: ['English', 'Bahasa Indonesia'],
  menu: [
    { id: 'nasi-ayam',   name: 'Nasi Ayam Geprek',      price: 18000, desc: 'smashed fried chicken, sambal, rice' },
    { id: 'nasi-rendang',name: 'Nasi Rendang Sapi',     price: 28000, desc: 'slow-braised beef rendang, rice' },
    { id: 'mie-goreng',  name: 'Mie Goreng Spesial',    price: 20000, desc: 'fried noodles, egg, chicken, vegetables' },
    { id: 'soto-ayam',   name: 'Soto Ayam',             price: 17000, desc: 'turmeric chicken soup, rice, lime' },
    { id: 'es-teh',      name: 'Es Teh Manis',          price: 5000,  desc: 'sweet iced tea' },
    { id: 'es-jeruk',    name: 'Es Jeruk',              price: 7000,  desc: 'fresh orange ice' },
    { id: 'kopi',        name: 'Kopi Tubruk',           price: 10000, desc: 'traditional black coffee' },
    { id: 'pisang-goreng',name:'Pisang Goreng',         price: 12000, desc: 'fried banana fritters, 5 pieces' },
  ],
  // Table-booking slots offered each day (24h local time).
  slots: ['11:00', '12:00', '13:00', '17:00', '18:00', '19:00', '20:00'],
  maxParty: 10,
};

export const rupiah = n => 'Rp' + n.toLocaleString('id-ID');
