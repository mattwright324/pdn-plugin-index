export function findAuthorId(plugins, author) {
    const matches = plugins.filter(plugin => String(plugin.author ?? "").trim().toLowerCase() === author);
    if (matches.length === 0) {
        return null;
    }

    const ids = matches.map(plugin => plugin.authorId);
    if (ids.some(id => !Number.isSafeInteger(id) || id <= 0)) {
        return null;
    }

    const uniqueIds = new Set(ids);
    return uniqueIds.size === 1 ? ids[0] : null;
}

export function buildSearchProperties(filters, defaults, resultCount, authorId) {
    if (!Number.isInteger(resultCount) || resultCount < 0) {
        return null;
    }

    const keyword = String(filters.keywords ?? "").trim();
    const changed = Object.entries(filters).filter(([key, value]) => key !== "keywords" && value !== defaults[key]);
    if (!keyword && changed.length === 0) {
        return null;
    }

    const params = new URLSearchParams();
    for (const [key, value] of changed) {
        if (key === "author") {
            if (Number.isSafeInteger(authorId) && authorId > 0) {
                params.set(key, String(authorId));
            }
        } else {
            params.set(key, value);
        }
    }

    return {
        keyword,
        other_params: params.toString(),
        result_count: resultCount,
    };
}

export function createSearchEventScheduler(send, delay = 750, timerApi = globalThis) {
    let timer = null;
    let lastSent = null;

    return properties => {
        if (timer !== null) {
            timerApi.clearTimeout(timer);
            timer = null;
        }

        if (!properties) {
            lastSent = null;
            return;
        }

        const fingerprint = JSON.stringify(properties);
        timer = timerApi.setTimeout(() => {
            timer = null;
            if (fingerprint === lastSent) {
                return;
            }

            lastSent = fingerprint;
            try {
                send?.(properties);
            } catch {
                // Analytics must not interfere with search.
            }
        }, delay);
    };
}