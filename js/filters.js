import {ui} from "dom";
import * as util from "util";

export const DEFAULTS = Object.freeze({
    keywords: "",
    keywordStyle: "all",
    author: "any",
    type: "any",
    status: "active",
    menu: "any",
    order: "relevance",
});

const CONTROLS = Object.freeze({
    keywords: ui.inputKeywords,
    keywordStyle: ui.comboKeywordStyle,
    author: ui.comboAuthor,
    type: ui.comboType,
    status: ui.comboStatus,
    menu: ui.comboMenu,
    order: ui.comboOrder,
});

const readFilters = () =>
    Object.fromEntries(Object.entries(CONTROLS).map(([key, control]) => [key, control.value.trim()]));

export function resetFilters() {
    for (const [key, control] of Object.entries(CONTROLS)) {
        control.value = DEFAULTS[key];
    }
}

export function normalizeFilters() {
    const filters = readFilters();
    for (const key of Object.keys(filters)) {
        if (key !== "keywords") {
            filters[key] = util.lower(filters[key]);
        }
    }
    return filters;
}

export function initFilterOptions(plugins) {
    const addOptions = (select, groups, label) => {
        const options = Object.keys(groups).sort(util.alphaSort).map(name => {
            const value = util.escapeHtml(util.lower(name));
            return `<option value="${value}">${util.escapeHtml(label(name, groups[name].length))}</option>`;
        }).join("");
        select.insertAdjacentHTML("beforeend", options);
    };

    const authors = util.groupBy(plugins, plugin => plugin.author);
    addOptions(ui.comboAuthor, authors, (name, count) => `${name} (${count})`);
    addOptions(ui.comboMenu, util.groupBy(plugins, plugin => plugin.menu), name => name);

    const appendCounts = (select, matches) => {
        for (const option of select.options) {
            option.text += ` (${plugins.filter(plugin => matches(plugin, option.value)).length})`;
        }
    };
    appendCounts(ui.comboStatus, (plugin, value) => plugin.matchesStatus(value));
    appendCounts(ui.comboType, (plugin, value) => plugin.matchesType(value));
}

export function applyUrlParams() {
    for (const [key, value] of new URL(window.location).searchParams) {
        if (!Object.hasOwn(CONTROLS, key)) {
            continue;
        }
        const control = CONTROLS[key];
        if (key === "keywords") {
            control.value = value.trim();
        } else if (control && util.hasOption(control, util.lower(value))) {
            control.value = util.lower(value);
        }
    }
}

export function buildPermalink() {
    const changed = Object.entries(readFilters()).filter(([key, value]) => value !== DEFAULTS[key]);
    const params = new URLSearchParams(changed);
    const hostUrl = window !== window.parent
        ? "https://forums.paint.net/PluginIndex"
        : window.location.origin + window.location.pathname;
    return `${hostUrl}?${params}`;
}
