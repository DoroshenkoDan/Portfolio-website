const screens = (id) => ({
  screen: `/textures/projects/${id}.webp`,
  screenMobile: `/textures/projects/${id}-mobile.webp`,
});

export const projects = [
  {
    id: 'revolution-auto',
    title: 'Revolution Auto',
    ...screens('revolution-auto'),
    site: 'https://revolution-auto.com.ua/uk',
    github: 'https://github.com/DoroshenkoDan/RV-Auto-website',
  },
  {
    id: 'rg-lawyer',
    title: 'RG Lawyer',
    ...screens('rg-lawyer'),
    site: 'https://rglawyer.com.ua',
    github: 'https://github.com/DoroshenkoDan/Website-for-Lawyer',
  },
  {
    id: 'remiword',
    title: 'Remiword',
    ...screens('remiword'),
    site: 'https://remiword.com',
    github: 'https://github.com/DoroshenkoDan/Remiword',
  },
  {
    id: 'born2codelab',
    title: 'Born2CodeLab',
    ...screens('born2codelab'),
    site: 'https://born2codelab.com',
    cookieAccept: 'Accept',
    github: null,
  },
  {
    id: 'marco',
    title: 'Marco',
    ...screens('marco'),
    site: 'https://www.marcofi.com',
    cookieAccept: 'Accept',
    github: null,
  },
  {
    id: 'pm-partners',
    title: 'Pm-Partners',
    ...screens('pm-partners'),
    site: 'https://www.pm-partners.com.au',
    github: null,
  },
  {
    id: 'glamp',
    title: 'Glamp',
    ...screens('glamp'),
    site: 'https://glamp.born2codelab.com',
    cookieAccept: 'Погоджуюсь',
    github: null,
  },
  {
    id: 'lemon-squizy',
    title: 'Lemon Squizy',
    ...screens('lemon-squizy'),
    site: 'https://lemonsquizy.net',
    github: null,
  },
];
