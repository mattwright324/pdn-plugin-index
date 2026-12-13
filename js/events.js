import {ui} from "dom";
import * as util from "util";
import {buildSearchProperties, createSearchEventScheduler, findAuthorId} from "analytics";
import {buildPermalink, DEFAULTS, normalizeFilters, resetFilters} from "filters";
import {refreshListing} from "listing";

export function enableDynamicTooltips() {
    document.addEventListener("mouseover", e => {
        const target = e.target.closest('[data-bs-toggle="tooltip"]');
        if (target && !bootstrap.Tooltip.getInstance(target)) {
            bootstrap.Tooltip.getOrCreateInstance(target).show();
        }
    });
}

let plugins = [];
let scheduleSearchEvent;

export function initEventListeners(indexedPlugins) {
    plugins = indexedPlugins;
    scheduleSearchEvent = createSearchEventScheduler(properties => {
        if (typeof window.plausible === "function") {
            window.plausible("pdnpi_search", {props: properties});
        }
    });

    const refreshAndTrack = (reorder = false) => trackSearch(refreshListing(reorder));
    const debouncedRefresh = util.debounce(() => refreshAndTrack(), 150);
    ui.inputKeywords.addEventListener("input", debouncedRefresh);

    for (const control of [ui.comboKeywordStyle, ui.comboStatus, ui.comboType, ui.comboAuthor, ui.comboMenu]) {
        control.addEventListener("change", () => refreshAndTrack());
    }

    ui.comboOrder.addEventListener("change", () => refreshAndTrack(true));
    ui.btnPermalink.addEventListener("click", copyPermalink);
    ui.btnResetFilters.addEventListener("click", () => {
        resetFilters();
        refreshAndTrack(true);
    });

    // Not Bootstrap collapse: its height animation can't apply to inline text, so it only adds a delay.
    ui.pluginList.addEventListener("click", e => {
        const toggle = e.target.closest(".desc-toggle");
        if (!toggle) {
            return;
        }
        const expanded = toggle.closest(".desc").classList.toggle("expanded");
        toggle.setAttribute("aria-expanded", String(expanded));
        toggle.textContent = expanded ? "Show less" : "Show more";
    });

    window.addEventListener("scroll", () => {
        ui.btnScrollToTop.classList.toggle("show", document.documentElement.scrollTop > 100);
    }, {passive: true});
    ui.btnScrollToTop.addEventListener("click", () => {
        window.scrollTo({top: 0, left: 0, behavior: "smooth"});
    });
}

export function trackSearch(resultCount) {
    if (!scheduleSearchEvent) {
        return;
    }

    const filters = normalizeFilters();
    const authorId = filters.author === DEFAULTS.author ? null : findAuthorId(plugins, filters.author);
    scheduleSearchEvent(buildSearchProperties(filters, DEFAULTS, resultCount, authorId));
}

let permalinkResetTimers = [];

async function copyPermalink() {
    const button = ui.btnPermalink;
    const tooltip = bootstrap.Tooltip.getOrCreateInstance(button);
    const icon = button.querySelector("i");

    const setState = (text, iconClass) => {
        tooltip.setContent({".tooltip-inner": text});
        icon.classList.remove("bi-link-45deg", "bi-check-lg", "bi-x-circle");
        icon.classList.add(iconClass);
    };

    permalinkResetTimers.forEach(clearTimeout);

    try {
        await navigator.clipboard.writeText(buildPermalink());
        setState("Copied!", "bi-check-lg");
    } catch (err) {
        console.error("Failed to copy:", err);
        setState("Failed to copy", "bi-x-circle");
    }

    permalinkResetTimers = [
        // Blur first, so the tooltip fades out before its text changes back.
        setTimeout(() => button.blur(), 1900),
        setTimeout(() => setState("Copy Permalink", "bi-link-45deg"), 2000),
    ];
}
