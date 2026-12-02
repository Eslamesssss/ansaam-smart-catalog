module.exports = function contact(request, response) {
  const whatsapp = process.env.ANSAAM_WHATSAPP_NUMBER || '';
  response.setHeader('Cache-Control', 'no-store');
  if (!/^[1-9]\d{6,14}$/.test(whatsapp)) {
    return response.status(503).json({ error: 'WhatsApp contact is unavailable' });
  }
  return response.status(200).json({ whatsapp });
};
