'use strict';
/** 46Wen: as it is up to 0.6 of full scale, then bent, never above 0.9. */
function softLimit(x) {
    const a = Math.abs(x);
    return a <= .6 ? x : Math.sign(x) * (.6 + .3 * Math.tanh((a - .6) / .3));
}
module.exports = { softLimit };
