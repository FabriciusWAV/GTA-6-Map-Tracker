/* ==========================================================================
   MAP BLIP ICONS — RECREATIONS, NOT ORIGINAL GAME ASSETS
   --------------------------------------------------------------------------
   No source we checked offers the real GTA VI blip artwork under a licence
   that allows reuse (see README ▸ Icons). Everything here is a vector
   recreation in the style of the in-game map:

   • NMP  – glyph paths from NoManPlay/gta6-map (src/components/gtaBlipIcons.tsx),
            hand-drawn recreations. MIT License:
              Copyright (c) 2026 Contributors
              Permission is hereby granted, free of charge, to any person obtaining a copy
              of this software and associated documentation files (the "Software"), to deal
              in the Software without restriction, including without limitation the rights
              to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
              copies of the Software, and to permit persons to whom the Software is
              furnished to do so, subject to the following conditions:
              The above copyright notice and this permission notice shall be included in all
              copies or substantial portions of the Software.
              THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND.
   • OWN  – drawn for this project.
   Tile colours follow the in-game conventions described by gtafieldguide.com
   (handbook/map-icons) where documented; `documented:false` marks icons whose
   in-game look is not documented anywhere we found (our own interpretation).
   All glyphs: 24×24 viewBox, single colour (currentColor).
   ========================================================================== */
App.Icons = (function () {
  var G = {
    /* ---------- NMP (MIT) ---------- */
    safehouse: { o: 'NMP', d: '<path fill-rule="evenodd" d="M12 2.5 2 11h3v10h14V11h3L12 2.5Zm-2 16.5v-5h4v5h-4Z"/>' },
    hotel: { o: 'NMP', d: '<path d="M2 6h2v6h16a2 2 0 0 1 2 2v5h-2v-3H4v3H2V6Z"/><circle cx="7.5" cy="9.2" r="2"/><path d="M10.5 7.5H18a3 3 0 0 1 3 3V11H10.5V7.5Z"/>' },
    gun: { o: 'NMP', d: '<path fill-rule="evenodd" d="M3 6.5h17.5a1 1 0 0 1 1 1v3.2a1 1 0 0 1-1 1H14l-.9 2.3H9.5L7.8 20H4.2l1.9-7.5H3a1 1 0 0 1-1-1V7.5a1 1 0 0 1 1-1Zm6.6 5.2-.5 1.3h2.6l.5-1.3H9.6Z"/>' },
    gas: { o: 'NMP', d: '<path fill-rule="evenodd" d="M4 3.5A1.5 1.5 0 0 1 5.5 2h8A1.5 1.5 0 0 1 15 3.5V10h1.5A2.5 2.5 0 0 1 19 12.5V16a1 1 0 0 0 2 0v-5.2l-2-2 1.2-1.2 2.4 2.4c.25.25.4.6.4.95V16a3 3 0 0 1-6 0v-3.5a.5.5 0 0 0-.5-.5H15v8h1v2H3v-2h1V3.5ZM6.5 5v5h6V5h-6Z"/>' },
    modshop: { o: 'NMP', d: '<path d="M21.2 6.8a5.5 5.5 0 0 1-7.4 7.1l-7.2 7.2a2.1 2.1 0 0 1-3-3l7.2-7.2a5.5 5.5 0 0 1 7.1-7.4l-3.1 3.1 2.3 2.3 3.1-3.1Z"/>' },
    carwash: { o: 'NMP', d: '<path fill-rule="evenodd" d="M5.5 12 7 8.5A2 2 0 0 1 8.8 7.3h6.4A2 2 0 0 1 17 8.5L18.5 12H20a1 1 0 0 1 1 1v5h-2v2h-2.5v-2h-9v2H5v-2H3v-5a1 1 0 0 1 1-1h1.5Zm2.2 0h8.6l-.9-2.5H8.6L7.7 12Zm-.2 3.8a1.2 1.2 0 1 0 0-2.4 1.2 1.2 0 0 0 0 2.4Zm9 0a1.2 1.2 0 1 0 0-2.4 1.2 1.2 0 0 0 0 2.4Z"/><circle cx="7" cy="4" r="1.3"/><circle cx="12" cy="3" r="1.5"/><circle cx="17" cy="4" r="1.3"/>' },
    clothes: { o: 'NMP', d: '<path d="M8.5 3.5 4 5.5 2 10.5l3.5 1.5 1-2.5V21h11V9.5l1 2.5 3.5-1.5-2-5-4.5-2a3.6 3.6 0 0 1-7 0Z"/>' },
    hair: { o: 'NMP', d: '<path d="M19.8 4.2 9.4 14.6l1.7 1.7L21.5 5.9a1.2 1.2 0 0 0-1.7-1.7Z"/><path d="M19.8 19.8 12.8 12.8l1.7-1.7 7 7a1.2 1.2 0 0 1-1.7 1.7Z"/><path d="M11.1 11.1 9.4 9.4 11.1 7.7l1.7 1.7-1.7 1.7Z"/><path fill-rule="evenodd" d="M6.5 4a3.2 3.2 0 1 0 0 6.4 3.2 3.2 0 0 0 0-6.4Zm0 1.8a1.4 1.4 0 1 1 0 2.8 1.4 1.4 0 0 1 0-2.8ZM6.5 13.6a3.2 3.2 0 1 0 0 6.4 3.2 3.2 0 0 0 0-6.4Zm0 1.8a1.4 1.4 0 1 1 0 2.8 1.4 1.4 0 0 1 0-2.8Z"/>' },
    tattoo: { o: 'NMP', d: '<path fill-rule="evenodd" d="M16.8 2.5 21.5 7.2l-2.3 2.3-4.7-4.7 2.3-2.3Zm-3.6 3.6 4.7 4.7-6.6 6.6-6.3 2.1 2.1-6.3 6.1-7.1Zm-1.7 6.4a1.3 1.3 0 1 0 0 2.6 1.3 1.3 0 0 0 0-2.6Z"/><path d="M3 20.5 6.8 19.2 4.8 17.2 3 20.5Z"/>' },
    shop: { o: 'NMP', d: '<path fill-rule="evenodd" d="M9.2 3.5 5.4 9H2v2.5h1.3l1.9 8.2A1.8 1.8 0 0 0 7 21h10a1.8 1.8 0 0 0 1.8-1.3l1.9-8.2H22V9h-3.4l-3.8-5.5-1.8 1.2L16 9H8l3-4.3-1.8-1.2ZM8.5 13v5h2v-5h-2Zm5 0v5h2v-5h-2Z"/>' },
    electronics: { o: 'NMP', d: '<path fill-rule="evenodd" d="M7 2.5A1.5 1.5 0 0 0 5.5 4v16A1.5 1.5 0 0 0 7 21.5h10a1.5 1.5 0 0 0 1.5-1.5V4A1.5 1.5 0 0 0 17 2.5H7Zm1.5 3h7v11h-7v-11Zm3.5 12.2a1.1 1.1 0 1 0 0 2.2 1.1 1.1 0 0 0 0-2.2Z"/>' },
    food: { o: 'NMP', d: '<path d="M5 2.5v6.5a3 3 0 0 0 2 2.8V21.5h2.5v-9.7a3 3 0 0 0 2-2.8V2.5H9.8v5H8.9v-5H7.6v5H6.7v-5H5Zm11.5 0A3.5 3.5 0 0 0 13 6v6.5h2.5v9H18V2.5h-1.5Z"/>' },
    bar: { o: 'NMP', d: '<path d="M3 3.5h18l-7.7 9.2v6.8h3.7v2H7v-2h3.7v-6.8L3 3.5Z"/>' },
    nightclub: { o: 'NMP', d: '<path d="M19 3 9 5.2v10.6a3.2 3.2 0 1 0 2 3V9.6l6-1.3v5.5a3.2 3.2 0 1 0 2 3V3Z"/>' },
    stripclub: { o: 'NMP', d: '<path d="M4.5 6.5 7 5.5l4.2 6.8c.9 1.4 2.4 2.2 4 2.2h3.3c1.6 0 2.5 1 2.5 2.4v1.6H11.8c-2 0-3.8-1-4.8-2.8L6 14v4.5H4.2V9.8c0-1.3.1-2.4.3-3.3Z"/>' },
    racetrack: { o: 'NMP', d: '<path fill-rule="evenodd" d="M4.5 3v18.5H7V14h12.5V4H7V3H4.5ZM7 6h3v3H7V6Zm6 0h3v3h-3V6Zm-3 3h3v3h-3V9Zm6 0h2v3h-2V9Z"/>' },
    sport: { o: 'NMP', d: '<path fill-rule="evenodd" d="M6 3.5h12V6h3v3.5a4.5 4.5 0 0 1-4.2 4.5 5.8 5.8 0 0 1-3.6 2.8V19h3.3v2.5h-9V19h3.3v-2.2A5.8 5.8 0 0 1 7.2 14 4.5 4.5 0 0 1 3 9.5V6h3V3.5ZM4.8 7.8v1.7a2.6 2.6 0 0 0 1.4 2.3V7.8H4.8Zm13 0v4a2.6 2.6 0 0 0 1.4-2.3V7.8h-1.4Z"/>' },
    gym: { o: 'NMP', d: '<path d="M2 9.5h2.2v5H2v-5Zm3.2-2.5h2.6v10H5.2V7Zm3.6 3.7h6.4v2.6H8.8v-2.6ZM16.2 7h2.6v10h-2.6V7Zm3.6 2.5H22v5h-2.2v-5Z"/>' },
    airport: { o: 'NMP', d: '<path d="M12 2c.9 0 1.6.7 1.6 1.6V9l7.4 4.2v2.1l-7.4-2.1v4.7l2.5 1.8V21.5L12 20.3 7.9 21.5v-1.8l2.5-1.8v-4.7L3 15.3v-2.1L10.4 9V3.6C10.4 2.7 11.1 2 12 2Z"/>' },
    marina: { o: 'NMP', d: '<path fill-rule="evenodd" d="M12 2.5a2.7 2.7 0 1 0 1.1 5.1V9.5H9.2v2h1.7v7a5.6 5.6 0 0 1-4.7-4l1.3-.2-2.8-3.1-2 3.7 1.3-.2A7.8 7.8 0 0 0 12 21.5a7.8 7.8 0 0 0 8-6.8l1.3.2-2-3.7-2.8 3.1 1.3.2a5.6 5.6 0 0 1-4.7 4v-7h1.7v-2h-3.9V7.6A2.7 2.7 0 0 0 12 2.5Zm0 1.7a1 1 0 1 1 0 2 1 1 0 0 1 0-2Z"/>' },
    transit: { o: 'NMP', d: '<path fill-rule="evenodd" d="M6.5 3A2.5 2.5 0 0 0 4 5.5v11A2.5 2.5 0 0 0 6.5 19h.7l-1.7 2.5H8l1.3-2.5h5.4l1.3 2.5h2.5L16.8 19h.7a2.5 2.5 0 0 0 2.5-2.5v-11A2.5 2.5 0 0 0 17.5 3h-11ZM6.5 6.5h11v5.5h-11V6.5ZM8 16.5a1.3 1.3 0 1 0 0-2.6 1.3 1.3 0 0 0 0 2.6Zm8 0a1.3 1.3 0 1 0 0-2.6 1.3 1.3 0 0 0 0 2.6Z"/>' },
    police: { o: 'NMP', d: '<path fill-rule="evenodd" d="M12 2.2 4 5.4v6.2c0 4.9 3.4 9.1 8 10.4 4.6-1.3 8-5.5 8-10.4V5.4L12 2.2Zm0 4.4 1.1 2.4 2.6.3-1.9 1.8.5 2.6-2.3-1.3-2.3 1.3.5-2.6-1.9-1.8 2.6-.3L12 6.6Z"/>' },
    hospital: { o: 'NMP', d: '<path d="M9 3h6v6h6v6h-6v6H9v-6H3V9h6V3Z"/>' },
    event: { o: 'NMP', d: '<path d="M13.2 2 4.5 13.3h6.2L9.8 22l9.7-11.8h-6.3L13.2 2Z"/>' },
    enterable: { o: 'NMP', d: '<path fill-rule="evenodd" d="M5 3h12a1 1 0 0 1 1 1v16h2v2H4v-2h1V3Zm9 2H7v15h7V5Zm-2 6.5a1.1 1.1 0 1 0 0 2.2 1.1 1.1 0 0 0 0-2.2Z"/>' },
    landmark: { o: 'NMP', d: '<path d="M12 2.4 14.9 8.4l6.6.9-4.8 4.6 1.2 6.6L12 17.3l-5.9 3.2 1.2-6.6L2.5 9.3l6.6-.9L12 2.4Z"/>' },
    building: { o: 'NMP', d: '<path d="M12 3 21 12l-9 9-9-9 9-9Z"/>' },

    /* ---------- OWN recreations ---------- */
    arrowhead: { o: 'OWN', d: '<path d="M12 2.5 20 21 12 16.6 4 21 12 2.5Z"/>' },
    book: { o: 'OWN', d: '<path d="M2.5 5.2c3.2-1.5 6.4-1.5 8.7.6v14.4c-2.3-1.7-5.5-1.7-8.7-.4V5.2Zm19 0c-3.2-1.5-6.4-1.5-8.7.6v14.4c2.3-1.7 5.5-1.7 8.7-.4V5.2Z"/>' },
    moneybag: { o: 'OWN', d: '<path fill-rule="evenodd" d="M8.6 2.5h6.8l-1.8 3.4h-3.2L8.6 2.5Zm1.6 4.6h3.6c3.8 2.3 6.7 6 6.7 9.5 0 3.2-3.2 4.9-8.5 4.9s-8.5-1.7-8.5-4.9c0-3.5 2.9-7.2 6.7-9.5Zm1 3v1.2h-.6a1.6 1.6 0 0 0-1.6 1.6v.7c0 .9.7 1.6 1.6 1.6h2.6v1h-4.1v1.6h2.1v1.2h1.6v-1.2h.6a1.6 1.6 0 0 0 1.6-1.6v-.7c0-.9-.7-1.6-1.6-1.6h-2.6v-1h4.1v-1.6h-2.1v-1.2h-1.6Z"/>' },
    magnifier: { o: 'OWN', d: '<path fill-rule="evenodd" d="M10 2.5a7.5 7.5 0 0 1 6 12l5.3 5.3-1.8 1.8-5.3-5.3A7.5 7.5 0 1 1 10 2.5Zm0 2.6a4.9 4.9 0 1 0 0 9.8 4.9 4.9 0 0 0 0-9.8Z"/>' },
    carfront: { o: 'OWN', d: '<path fill-rule="evenodd" d="M6.3 4.5h11.4l2.4 6.2h1.4v4.2h-1.6V19h-3v-2.4H7.1V19h-3v-4.1H2.5v-4.2h1.4l2.4-6.2Zm1.8 2.2-1.5 4h10.8l-1.5-4H8.1Zm-.5 6a1.4 1.4 0 1 0 0 2.8 1.4 1.4 0 0 0 0-2.8Zm8.8 0a1.4 1.4 0 1 0 0 2.8 1.4 1.4 0 0 0 0-2.8Z"/>' },
    garage: { o: 'OWN', d: '<path fill-rule="evenodd" d="M2.5 9.6 12 3.8l9.5 5.8V20.5h-2.8v-8.6H5.3v8.6H2.5V9.6Zm4.4 3.8h10.2v1.8H6.9v-1.8Zm0 3.1h10.2v1.8H6.9v-1.8Zm0 3.1h10.2v1.9H6.9v-1.9Z"/>' },
    exclaim: { o: 'OWN', d: '<path d="M10.3 2.8h3.4l-.6 11.6h-2.2l-.6-11.6Zm1.7 13.6a2.1 2.1 0 1 1 0 4.2 2.1 2.1 0 0 1 0-4.2Z"/>' },
    question: { o: 'OWN', d: '<path d="M12 2.8c3.1 0 5.3 1.9 5.3 4.6 0 2.1-1.2 3.2-2.7 4.2-1.1.7-1.4 1.2-1.4 2.2v.7h-2.5v-.9c0-1.7.7-2.6 2-3.5 1.2-.8 1.9-1.4 1.9-2.5 0-1.3-1.1-2.1-2.6-2.1-1.6 0-2.6.9-2.8 2.4H6.7C6.9 4.8 9 2.8 12 2.8Zm0 13.8a2 2 0 1 1 0 4 2 2 0 0 1 0-4Z"/>' },
    balaclava: { o: 'OWN', d: '<path fill-rule="evenodd" d="M12 2.2c4.5 0 7.7 3.5 7.7 8.5v5.6c0 3.2-3.5 5.5-7.7 5.5s-7.7-2.3-7.7-5.5v-5.6c0-5 3.2-8.5 7.7-8.5ZM7.2 9.9v2.8h9.6V9.9H7.2Zm2.7 6.2v2.2h4.2v-2.2H9.9Z"/>' },
    bank: { o: 'OWN', d: '<path d="M12 2.3 21.6 7.4v2.1H2.4V7.4L12 2.3ZM4.4 11h2.6v6.6H4.4V11Zm4.5 0h2.6v6.6H8.9V11Zm4.6 0h2.6v6.6h-2.6V11Zm4.5 0h2.6v6.6H18V11ZM2.8 19h18.4v2.6H2.8V19Z"/>' },
    payday: { o: 'OWN', d: '<path fill-rule="evenodd" d="M14.2 2.5a4.7 4.7 0 1 1 0 9.4 4.7 4.7 0 0 1 0-9.4Zm-.6 1.6v.8a1.4 1.4 0 0 0-1.2 1.4c0 .8.6 1.3 1.6 1.5l.6.1c.3.1.4.2.4.4s-.2.4-.6.4c-.5 0-.8-.2-.9-.6h-1.3c.1.9.7 1.4 1.4 1.6v.8h1.2v-.8a1.5 1.5 0 0 0 1.3-1.5c0-.8-.6-1.3-1.6-1.5l-.6-.1c-.3-.1-.4-.2-.4-.4s.2-.4.5-.4c.4 0 .7.2.8.5h1.3c-.1-.8-.6-1.3-1.3-1.5v-.7h-1.2ZM2 13.6h3.6l4.4 1.4c.8.3 1.3 1 1.3 1.8h3.9l4.6-2.4c1-.5 2.2.3 2.2 1.4 0 .6-.3 1.1-.8 1.4l-7.4 4.3H5.2V20H2v-6.4Z"/>' },
    gem: { o: 'OWN', d: '<path fill-rule="evenodd" d="M6.8 3.5h10.4l4.8 5.8L12 21.2 2 9.3l4.8-5.8Zm.9 2.1L5.6 8.4h3.8L11 5.6H7.7Zm5.3 0 1.6 2.8h3.8l-2.1-2.8H13Zm-4.3 4.9L12 17.1l3.3-6.6H8.7Z"/>' },
    vault: { o: 'OWN', d: '<path fill-rule="evenodd" d="M3.8 2.8h16.4c.6 0 1 .4 1 1v14.9c0 .6-.4 1-1 1h-.9v1.7h-3v-1.7H7.7v1.7h-3v-1.7h-.9c-.6 0-1-.4-1-1V3.8c0-.6.4-1 1-1ZM12 6a5.2 5.2 0 1 0 0 10.4A5.2 5.2 0 0 0 12 6Zm0 2.6a2.6 2.6 0 1 1 0 5.2 2.6 2.6 0 0 1 0-5.2Z"/>' },
    lockup: { o: 'OWN', d: '<path fill-rule="evenodd" d="M2.5 8.8 12 3.8l9.5 5v11.7h-19V8.8Zm8.6 2.4v1.1h-.7a1.6 1.6 0 0 0-1.6 1.6v.6c0 .9.7 1.6 1.6 1.6h2.6v.9H8.8v1.6h2.3v1.2h1.8v-1.2h.7a1.6 1.6 0 0 0 1.6-1.6v-.6c0-.9-.7-1.6-1.6-1.6h-2.6v-.9h4.2v-1.6h-2.3v-1.1h-1.8Z"/>' },
    drone: { o: 'OWN', d: '<path d="M2.5 4.5h7v1.6H6.8v2.2h1.9l2 2.2h2.6l2-2.2h1.9V6.1h-2.7V4.5h7v1.6h-2.7v2.2h.9v2.4h-3l-1.5 1.6v1.4l1.5 1.6h3v2.4h-.9v2.2h2.7v1.6h-7v-1.6h2.7v-2.2h-1.9l-2-2.2h-2.6l-2 2.2H6.8v2.2h2.7v1.6h-7v-1.6h2.7v-2.2h-.9v-2.4h3l1.5-1.6v-1.4L7.3 10.7h-3V8.3h.9V6.1H2.5V4.5Z"/>' },
    target: { o: 'OWN', d: '<path fill-rule="evenodd" d="M12 2a10 10 0 1 1 0 20 10 10 0 0 1 0-20Zm0 2.4a7.6 7.6 0 1 0 0 15.2 7.6 7.6 0 0 0 0-15.2Zm0 2.4a5.2 5.2 0 1 1 0 10.4 5.2 5.2 0 0 1 0-10.4Zm0 2.4a2.8 2.8 0 1 0 0 5.6 2.8 2.8 0 0 0 0-5.6Z"/>' },
    golf: { o: 'OWN', d: '<path d="M8 2.3h1.9l9 4.3-9 4.3v6.2c3 .3 5.2 1.3 5.2 2.5 0 1.4-3.1 2.5-7 2.5s-7-1.1-7-2.5c0-1.2 2.6-2.2 6.9-2.5V2.3Z"/>' },
    eightball: { o: 'OWN', d: '<path fill-rule="evenodd" d="M12 2a10 10 0 1 1 0 20 10 10 0 0 1 0-20Zm0 4.6a3.6 3.6 0 1 0 0 7.2 3.6 3.6 0 0 0 0-7.2Zm-.1 1.4c.8 0 1.3.4 1.3 1 0 .3-.2.6-.5.8.4.2.6.6.6 1 0 .7-.6 1.2-1.4 1.2s-1.4-.5-1.4-1.2c0-.4.2-.8.6-1-.3-.2-.5-.5-.5-.8 0-.6.5-1 1.3-1Z"/>' },
    basketball: { o: 'OWN', d: '<path d="M11 2.1V11H2.1A10 10 0 0 1 11 2.1ZM13 2.1A10 10 0 0 1 21.9 11H13V2.1ZM2.1 13H11v8.9A10 10 0 0 1 2.1 13Zm10.9 0h8.9a10 10 0 0 1-8.9 8.9V13Z"/>' },
    joystick: { o: 'OWN', d: '<path d="M12 2.5a3.2 3.2 0 0 1 1.1 6.2V14.5h-2.2V8.7A3.2 3.2 0 0 1 12 2.5ZM4.2 15.3h15.6c.7 0 1.2.5 1.2 1.2v3.8c0 .7-.5 1.2-1.2 1.2H4.2c-.7 0-1.2-.5-1.2-1.2v-3.8c0-.7.5-1.2 1.2-1.2Z"/>' },
    lotus: { o: 'OWN', d: '<path d="M12 2.4a2.6 2.6 0 1 1 0 5.2 2.6 2.6 0 0 1 0-5.2ZM9.4 8.6h5.2l1.2 5.3 4 1.9-.8 1.9-4.4-1.7-.3-1.4v2.3l4 1.9c.9.4.6 1.6-.3 1.6H6c-.9 0-1.2-1.2-.3-1.6l4-1.9v-2.3l-.3 1.4L5 17.7l-.8-1.9 4-1.9 1.2-5.3Z"/>' },
    flamingo: { o: 'OWN', d: '<path d="M9.6 2.3c1.9 0 3.3 1.3 3.3 3 0 1.3-.7 2.1-1.5 2.9-.6.6-.8 1.1-.3 1.6.4.4 1.3.6 2.6.6 3.1 0 5.3 2 5.3 4.4 0 2.5-2.4 4.2-5.6 4.2h-.6v3.2h-1.6v-3.2h-1v3.2H8.6v-3.5c-1.6-.6-2.6-2-2.6-3.5 0-1.7 1.1-2.7 2.7-3.5.9-.5 1.3-1 1.3-1.6 0-.6-.4-1-1-1.3L5.7 9.4l-.5-1 2.5-2c-.1-.4-.2-.8-.2-1.2 0-1.7 1-2.9 2.1-2.9Z"/>' },
    cards: { o: 'OWN', d: '<path d="M8.2 2.8h11c.6 0 1 .4 1 1v13.8c0 .6-.4 1-1 1h-11c-.6 0-1-.4-1-1V3.8c0-.6.4-1 1-1ZM4.3 6.2h1.6v13.4c0 .3.2.5.5.5h9.6v1.6H5.3c-.6 0-1-.4-1-1V6.2Z"/>' },
    magazine: { o: 'OWN', d: '<path fill-rule="evenodd" d="M4.5 2.8h12l3 3v15.4h-15V2.8Zm2.6 2.6v4.4h9.8V5.4H7.1Zm0 6.3v1.6h9.8v-1.6H7.1Zm0 3.1v1.6h9.8v-1.6H7.1Zm0 3.1v1.4h6.3v-1.4H7.1Z"/>' },
    anchor: { o: 'OWN', d: '<path fill-rule="evenodd" d="M12 2.3a2.6 2.6 0 0 1 1.2 4.9v1.3H16V10h-2.8v9.4a6.2 6.2 0 0 0 5.1-4.9l-1.6.3 2.4-3.7 2.3 3.9-1.5-.2A8.2 8.2 0 0 1 12 21.7a8.2 8.2 0 0 1-7.9-6.9l-1.5.2 2.3-3.9 2.4 3.7-1.6-.3a6.2 6.2 0 0 0 5.1 4.9V10H8V8.5h2.8V7.2A2.6 2.6 0 0 1 12 2.3Zm0 1.5a1.1 1.1 0 1 0 0 2.2 1.1 1.1 0 0 0 0-2.2Z"/>' },
    chest: { o: 'OWN', d: '<path d="M3.5 9a5 5 0 0 1 5-5h7a5 5 0 0 1 5 5v1h-17V9Zm0 2.6h7.4v2.6h2.2v-2.6h7.4V20h-17v-8.4Z"/>' },
    underbridge: { o: 'OWN', d: '<path d="M1.5 4h21v3.2h-2.1a8.4 8.4 0 0 0-16.8 0H1.5V4Z"/><path d="M5.2 14.6h13.6l-1.5 1.5h-3.6l-2.4 3.4h-1.8l1.1-3.4H8.3l-1 1.1H6l.5-1.6-1.3-1Z"/><path d="M1.5 21h21v1.5h-21z"/>' },
    knifeflight: { o: 'OWN', d: '<path d="M12 1.5c.9 0 1.4 1.1 1.4 2.4v5.3l7.6 3.5v2.1l-7.6-1.9v5l2.4 1.9v1.7L12 20.6l-3.8.9v-1.7l2.4-1.9v-5L3 14.8v-2.1l7.6-3.5V3.9c0-1.3.5-2.4 1.4-2.4Z" transform="rotate(90 12 12)"/>' },
    parachute: { o: 'OWN', d: '<path d="M12 2C6.5 2 2.3 5.6 2 10.2h20C21.7 5.6 17.5 2 12 2Z"/><path d="M3.2 11.2 10.4 17h3.2l7.2-5.8h-1.9L13 15.6h-2l-5.9-4.4H3.2Z"/><circle cx="12" cy="18.4" r="1.4"/><path d="M10.6 20h2.8l.4 2.5h-3.6z"/>' },
    ramp: { o: 'OWN', d: '<path d="M2 20.8 18.5 12.2v8.6H2ZM13.6 2.8h7.6v7.6l-2.8-2.8-4.9 4.9-1.9-1.9 4.9-4.9-2.9-2.9Z"/>' },
    spraygun: { o: 'OWN', d: '<path d="M4 3.5h9.5v3.1h2.7l3.3 2.6v2.7h-3.3v1.2h-2.7v2.6H8.8L7.2 21H3.5l1.7-5.3H4V3.5Zm16.2.3h1.5v1.5h-1.5V3.8Zm0 2.9h1.5v1.5h-1.5V6.7Zm0 2.9h1.5v1.5h-1.5V9.6Z"/>' },
    wainkeye: { o: 'OWN', d: '<path fill-rule="evenodd" d="M12 5c4.8 0 8.4 3.6 10 7-1.6 3.4-5.2 7-10 7S3.6 15.4 2 12c1.6-3.4 5.2-7 10-7Zm0 2.8a4.2 4.2 0 1 0 0 8.4 4.2 4.2 0 0 0 0-8.4Zm0 2.3a1.9 1.9 0 1 1 0 3.8 1.9 1.9 0 0 1 0-3.8Z"/>' },
    check: { o: 'OWN', d: '<path d="M9.3 16.2 4.8 11.7 3 13.5l6.3 6.3L21 8.1l-1.8-1.8L9.3 16.2Z"/>' },
    eye: { o: 'OWN', d: '<path fill-rule="evenodd" d="M12 5c4.8 0 8.4 3.6 10 7-1.6 3.4-5.2 7-10 7S3.6 15.4 2 12c1.6-3.4 5.2-7 10-7Zm0 3a4 4 0 1 0 0 8 4 4 0 0 0 0-8Z"/>' },
    eyeoff: { o: 'OWN', d: '<path d="M3.3 2 22 20.7 20.7 22l-3.3-3.3A10.7 10.7 0 0 1 12 20c-4.8 0-8.4-3.6-10-7 .9-1.8 2.3-3.7 4.1-5.1L2 3.3 3.3 2Zm5 7.3A4 4 0 0 0 13.7 14.7L8.3 9.3ZM12 6c4.8 0 8.4 3.6 10 7-.6 1.2-1.4 2.4-2.4 3.5l-3.3-3.3A4.4 4.4 0 0 0 11.8 8.7L9.4 6.3C10.2 6.1 11.1 6 12 6Z"/>' },
    locate: { o: 'OWN', d: '<path fill-rule="evenodd" d="M11 1.5h2v2.6A8 8 0 0 1 19.9 11h2.6v2h-2.6A8 8 0 0 1 13 19.9v2.6h-2v-2.6A8 8 0 0 1 4.1 13H1.5v-2h2.6A8 8 0 0 1 11 4.1V1.5ZM12 6a6 6 0 1 0 0 12 6 6 0 0 0 0-12Zm0 3.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5Z"/>' }
  };

  /* GTADB landmark tag -> glyph (rule table from NoManPlay/gta6-map src/data/blipRules.json, MIT) */
  var TAG_RULES = [
    [['#safehouse'], 'safehouse'], [['#guns'], 'gun'], [['#fence', 'fence'], 'lockup'],
    [['#modshop', "#pay'n'spray", '#bikeshop'], 'modshop'], [['#nightclub'], 'nightclub'], [['#stripclub'], 'stripclub'],
    [['#racetrack'], 'racetrack'], [['#airport', '#airbase', '#blimp'], 'airport'], [['#marina'], 'marina'],
    [['#police', '#jail'], 'police'], [['#hospital'], 'hospital'], [['events'], 'event'], [['#gas'], 'gas'],
    [['#carwash'], 'carwash'], [['hotel'], 'hotel'], [['#clothes', '#shoes', '#jewelry'], 'clothes'], [['#hair'], 'hair'],
    [['#tattoos'], 'tattoo'], [['#electronics'], 'electronics'], [['#bar', '#drinks'], 'bar'],
    [['#food', '#fastfood', 'restaurant', 'fastfood'], 'food'], [['#gym'], 'gym'],
    [['#tennis', '#golf', '#volleyball', '#ferriswheel', 'leisure', 'recreation'], 'sport'],
    [['#bus', '#train', '#metro', '#metromover', 'transportation'], 'transit'],
    [['#supermarket', '#vendor', '#pharmacy', '#liquor', 'supermarket', 'retail', 'service'], 'shop'],
    [['government', 'public'], 'police'], [['landmark', 'point-of-interest', 'natural'], 'landmark'], [['enterable'], 'enterable']
  ];
  function glyphForTags(tags) {
    tags = tags || [];
    for (var i = 0; i < TAG_RULES.length; i++) {
      for (var j = 0; j < TAG_RULES[i][0].length; j++) if (tags.indexOf(TAG_RULES[i][0][j]) >= 0) return TAG_RULES[i][1];
    }
    return 'building';
  }

  /* ---------- user-supplied icon sheet (assets/blips/sheet.webp) ----------
     1344×1356 px, 84 px icons on a 96 px grid starting at (6,6); rows 1–11 used.
     This is game artwork (© Rockstar Games) supplied by the site owner for private use.
     Toggle in Data & map tools; falls back to the recreated SVG set. */
  var LS_SET = 'gta6tracker.iconset.v1';
  var useSheet = (function () { try { return localStorage.getItem(LS_SET) !== 'recreated'; } catch (e) { return true; } })();
  function sprite(rc, cls) {
    var x = (6 + 96 * (rc[1] - 1)) / 84, y = (6 + 96 * (rc[0] - 1)) / 84;
    return '<span class="spr ' + (cls || '') + '" style="--x:' + x.toFixed(5) + ';--y:' + y.toFixed(5) + '"></span>';
  }

  /* IGN's type for a marker (kept as `location` once loaded, e.g. "Knife Flight") */
  function kindOf(item) { return (item.ign && item.ign.type) || item.location || ''; }

  function svg(name, cls) {
    var g = G[name] || G.building;
    return '<svg class="' + (cls || 'gl') + '" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">' + g.d + '</svg>';
  }
  /* Blip tile: coloured rounded square + glyph (the in-game map style). */
  function tile(look, cls) {
    if (look.sheet) return '<span class="blip spr-tile ' + (cls || '') + '">' + sprite(look.sheet) + '</span>';
    return '<span class="blip ' + (cls || '') + '" style="--bg:' + look.bg + ';--fg:' + look.fg + '">' + svg(look.glyph) + '</span>';
  }

  return {
    svg: svg, tile: tile, sprite: sprite, glyphForTags: glyphForTags, kindOf: kindOf,
    usingSheet: function () { return useSheet; },
    setSheet: function (on) { try { localStorage.setItem(LS_SET, on ? 'sheet' : 'recreated'); } catch (e) {} location.reload(); },
    origin: function (name) { return (G[name] || G.building).o; },
    /* look for a subcategory (optionally overridden per item, e.g. landmarks) */
    look: function (sub, item) {
      var k = item && sub.kinds && sub.kinds[kindOf(item)];     // e.g. Stunts: Under the Bridge, Knife Flight, Base Jump
      var sheet = (k && k.sheet) || sub.sheet;
      return { glyph: (item && item.blip) || (k && k.blip) || sub.blip || 'building', bg: sub.color || '#3a4150', fg: sub.fg || '#ffffff',
               sheet: useSheet && !(item && item.blip) && sheet ? sheet : null };
    },
    /* markers that share this key look the same (used to pick a cluster's icon) */
    lookKey: function (item) { return item ? (item.blip || '') + '|' + kindOf(item) : ''; }
  };
})();
