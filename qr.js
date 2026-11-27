const http = require('http');
const QRCode = require('qrcode');

const upiId = process.env.MERCHANT_VPA || 'yourname@bank';
const amount = process.env.AMOUNT || '1';
const link = `upi://pay?pa=${upiId}&pn=FUSION%20CARS&am=${amount}&cu=INR`;

http.createServer(async (req, res) => {
  const qr = await QRCode.toDataURL(link);
  res.writeHead(200, { 'Content-Type': 'text/html' });
  res.end(`<h2>Pay Rs ${amount} to ${upiId}</h2><img src="${qr}" width="260">`);
}).listen(3001, () => console.log('Open http://localhost:3001'));