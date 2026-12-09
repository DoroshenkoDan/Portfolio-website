const phone = "+380960142871";
const phoneLabel = "+380 96 014 28 71";
const email = "doroshenko.daniil.a@gmail.com";

export const home = {city: "Kyiv", country: "UA", lat: 50.45, lon: 30.52};

export const contacts = [
  {id: "telegram", label: "Telegram", value: "@DoroshenkoDan", href: "https://t.me/DoroshenkoDan"},
  {id: "whatsapp", label: "WhatsApp", value: phoneLabel, copy: phone, href: `https://wa.me/${phone.slice(1)}`},
  {id: "viber", label: "Viber", value: phoneLabel, copy: phone, href: `viber://chat?number=%2B${phone.slice(1)}`},
  {id: "linkedin", label: "LinkedIn", value: "/in/doroshenkodan", copy: "https://www.linkedin.com/in/doroshenkodan/", href: "https://www.linkedin.com/in/doroshenkodan/"},
  {id: "phone", label: "Phone", value: phoneLabel, copy: phone, href: `tel:${phone}`},
  {id: "email", label: "Email", value: email, href: `mailto:${email}`},
];
