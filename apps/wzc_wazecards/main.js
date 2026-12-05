'use strict';
/**
 * Waze Cards (46Wen): the switch and settings for the wazecard service (MIT, h4m4d).
 *
 * The kit keeps the settings in this app's data/settings.json. The service (root) finds this app by its
 * package name, wzc_wazecards, reads that file and follows it within a couple of seconds. This app draws
 * nothing and reads no car signal: it is only the place in iDrive to change what the service does.
 */
const mgu = require('./kit/mgu');

const MODE = { cards: 'cards over the cluster', map: "Waze's map in the cluster's map area" };

mgu.run({
    async start(ctx) {
        const { ui, settings } = ctx;
        const show = () => ui.text('MENU_INFO', settings.get('enabled') === false
            ? 'Off: nothing is drawn on the cluster'
            : `On: ${MODE[settings.get('mode')] || MODE.cards}, while Waze guides in CarPlay`);
        settings.onChange(show);
        ui.onVisible((name, on) => { if (name === 'MAIN' && on) show(); });
        show();
    },
});
