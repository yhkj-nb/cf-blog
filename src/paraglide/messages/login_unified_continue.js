/* eslint-disable */
import { getLocale, experimentalStaticLocale } from '../runtime.js';

/** @typedef {import('../runtime.js').LocalizedString} LocalizedString */

/** @typedef {{}} Login_Unified_ContinueInputs */

const zh_login_unified_continue = /** @type {(inputs: Login_Unified_ContinueInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`使用云痕统一登录`)
};

const en_login_unified_continue = /** @type {(inputs: Login_Unified_ContinueInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Continue with Yunhen Unified Login`)
};

/**
* | output |
* | --- |
* | "Continue with Yunhen Unified Login" |
*
* @param {Login_Unified_ContinueInputs} inputs
* @param {{ locale?: "zh" | "en" }} options
* @returns {LocalizedString}
*/
export const login_unified_continue = /** @type {((inputs?: Login_Unified_ContinueInputs, options?: { locale?: "zh" | "en" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Login_Unified_ContinueInputs, { locale?: "zh" | "en" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "en") return en_login_unified_continue(inputs)
	return zh_login_unified_continue(inputs)
});