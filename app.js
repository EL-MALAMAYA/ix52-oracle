"use strict";

var STORE_KEY = "ix52-2026-v1";
var VIEWS = ["oracle", "artists", "practice", "bible", "about"];

var state = {
    suit: "",
    rank: "",
    cardCode: "",
    step: "sense",
    capacity: "ordinary",
    lowStim: false,
    saveLocal: false,
    sessionNote: "",
    invalid: false
};

var store = loadStore();
var rankOrigin = 0;
var rankSliding = false;
var rankSlideToken = 0;
var rankSuppressClick = false;

function loadStore() {
    try {
        var parsed = JSON.parse(localStorage.getItem(STORE_KEY) || "{}");
        parsed.notes = parsed.notes || {};
        parsed.cycles = parsed.cycles || {};
        if (!parsed.version && parsed.draws && Object.keys(parsed.draws).length) {
            var legacyId = "legacy-2026-11-17";
            parsed.cycles[legacyId] = {
                id: legacyId,
                start: "2026-11-17",
                created: "2026-11-17",
                draws: parsed.draws,
                notes: parsed.notes
            };
            parsed.activeCycleId = legacyId;
        }
        parsed.version = 2;
        delete parsed.draws;
        return parsed;
    } catch (error) {
        return { version: 2, notes: {}, cycles: {} };
    }
}

function activeCycle() {
    if (!store.activeCycleId) return null;
    return store.cycles[store.activeCycleId] || null;
}

function localToday() {
    var date = new Date();
    var month = String(date.getMonth() + 1).padStart(2, "0");
    var day = String(date.getDate()).padStart(2, "0");
    return date.getFullYear() + "-" + month + "-" + day;
}

function saveStore() {
    try {
        localStorage.setItem(STORE_KEY, JSON.stringify(store));
    } catch (error) {
        /* Private browsing can block storage. The reading still works. */
    }
}

function addDays(iso, amount) {
    return addCalendarDays(iso, amount);
}

function dayNumber(iso) {
    var cycle = activeCycle();
    if (!cycle) return null;
    return practiceDayNumber(cycle.start, iso);
}

function formatDate(iso) {
    var parts = iso.split("-").map(Number);
    return new Intl.DateTimeFormat("en-GB", {
        day: "numeric",
        month: "long",
        year: "numeric",
        timeZone: "UTC"
    }).format(new Date(Date.UTC(parts[0], parts[1] - 1, parts[2])));
}

function parseCode(code) {
    var split = code.indexOf("_");
    var suitKey = code.slice(0, split);
    var rankKey = code.slice(split + 1);
    var rankMap = { ace: "Ace", jack: "Jack", queen: "Queen", king: "King" };
    return {
        suit: suitKey.charAt(0).toUpperCase() + suitKey.slice(1),
        rank: rankMap[rankKey] || rankKey
    };
}

function cardLabel(suit, rank) {
    return RANK_LABELS_2026[rank] + " of " + suit;
}

function codeFor(suit, rank) {
    var rankKey = { Ace: "ace", Jack: "jack", Queen: "queen", King: "king" }[rank] || rank;
    return suit.toLowerCase() + "_" + rankKey;
}

var oracleByCode = {};
ORACLE_2026.forEach(function (card) { oracleByCode[card.card_code] = card; });

var artistByCard = {};
var artistById = {};
ARTISTS_2026.forEach(function (artist) {
    artistById[artist.artist_id] = artist;
    if (artist.card_code) artistByCard[artist.card_code] = artist;
});

var assetByCard = {};
ASSETS_2026.forEach(function (asset) {
    if (asset.card_code) assetByCard[asset.card_code] = asset;
});

function getCard(code) {
    var oracle = oracleByCode[code];
    if (!oracle) return null;
    var parts = parseCode(code);
    var suit = SUITS_2026[parts.suit];
    var artist = artistByCard[code];
    var asset = assetByCard[code];
    return {
        code: code,
        suit: parts.suit,
        rank: parts.rank,
        label: cardLabel(parts.suit, parts.rank),
        suitMeta: suit,
        archetype: RANK_ARCHETYPES_2026[parts.rank],
        oracle: oracle,
        artist: artist,
        asset: asset
    };
}

function canShowImage(asset) {
    return Boolean(asset && asset.image_url);
}

function applyDeck() {
    if (typeof DECK_2026 === "undefined") return;
    var byAsset = {};
    ASSETS_2026.forEach(function (asset) { byAsset[asset.asset_id] = asset; });
    DECK_2026.forEach(function (row) {
        var artist = artistByCard[row.card_code];
        if (!artist) {
            artist = ARTISTS_2026.filter(function (item) {
                return item.artist_name === row.artist_name;
            })[0];
        }
        if (artist) {
            artist.artist_name = row.artist_name;
            artist.social_url = row.artist_social_url;
            artist.social_platform = "instagram";
            artist.social_verification_status = "verified";
        }
        var asset = assetByCard[row.card_code] || byAsset[row.card_code];
        if (asset) {
            asset.image_url = row.card_image_url;
            asset.display_permitted = true;
            asset.image_rights_status = "supplied";
            asset.image_alt = row.card_label + ", artwork by " + row.artist_name;
            asset.is_code_red_exclusive = row.is_code_red_exclusive;
        }
        if (oracleByCode[row.card_code]) oracleByCode[row.card_code].is_code_red_exclusive = row.is_code_red_exclusive;
    });
}

function handleFrom(url) {
    try {
        var path = new URL(url).pathname.replace(/\/+$/, "");
        var handle = path.split("/").filter(Boolean).pop();
        return handle ? "@" + handle : "";
    } catch (error) {
        return "";
    }
}

function socialAnchor(url) {
    var link = el("a", "social-link", "Instagram ↗");
    link.href = url;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    return link;
}

function el(tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined && text !== null) node.textContent = text;
    return node;
}

function announce(message) {
    document.getElementById("live").textContent = message;
}

function toast(message) {
    var node = document.getElementById("toast");
    node.textContent = message;
    node.hidden = false;
    window.setTimeout(function () { node.hidden = true; }, 1800);
}

function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(function () {
            toast("Copied");
        }).catch(function () {
            fallbackCopy(text);
        });
        return;
    }
    fallbackCopy(text);
}

function fallbackCopy(text) {
    var area = document.createElement("textarea");
    area.value = text;
    area.setAttribute("readonly", "");
    area.style.position = "fixed";
    area.style.left = "-9999px";
    document.body.appendChild(area);
    area.select();
    try {
        document.execCommand("copy");
        toast("Copied");
    } catch (error) {
        toast("Copy did not work");
    }
    document.body.removeChild(area);
}

function currentView() {
    var hash = (location.hash || "").replace("#", "").split("?")[0];
    if (hash === "body") return "oracle";
    if (VIEWS.indexOf(hash) !== -1) return hash;
    var path = location.pathname.replace(/\/index\.html$/, "").replace(/\/$/, "");
    if (path.endsWith("/bible")) return "bible";
    if (path.endsWith("/body")) return "oracle";
    return "oracle";
}

function showView(name) {
    var hash = (location.hash || "").replace("#", "").split("?")[0];
    var path = location.pathname.replace(/\/index\.html$/, "").replace(/\/$/, "");
    if (hash === "body" || (!hash && path.endsWith("/body"))) state.step = "body";
    VIEWS.forEach(function (view) {
        var section = document.getElementById("view-" + view);
        var on = view === name;
        section.hidden = !on;
    });
    document.querySelectorAll("#siteNav a").forEach(function (link) {
        if (link.getAttribute("href") === "#" + name) link.setAttribute("aria-current", "page");
        else link.removeAttribute("aria-current");
    });
    var nav = document.getElementById("siteNav");
    nav.classList.remove("is-open");
    document.getElementById("navToggle").setAttribute("aria-expanded", "false");
    if (name === "oracle" && state.cardCode) renderOracle();
    if (name === "artists") renderGallery();
    if (name === "practice") renderPractice();
    if (name === "bible" && typeof openBible === "function") openBible();
}

function setCard(code, options) {
    options = options || {};
    var card = getCard(code);
    state.invalid = false;
    if (!card) {
        state.cardCode = "";
        state.invalid = Boolean(code);
        renderOracle();
        return;
    }
    state.cardCode = code;
    state.suit = card.suit;
    state.rank = card.rank;
    if (!PRACTICE_STEPS_2026.some(function (step) { return step.id === state.step; })) state.step = "sense";
    state.closedReading = false;
    var cycle = activeCycle();
    state.sessionNote = "";
    if (cycle && cycle.notes && cycle.notes[code]) state.sessionNote = cycle.notes[code];
    else if (store.notes && store.notes[code]) state.sessionNote = store.notes[code];
    syncChoiceButtons();
    var url = new URL(location.href);
    url.searchParams.set("card", code);
    if (!url.hash) url.hash = "oracle";
    history.replaceState(null, "", url);
    renderOracle();
    announce(card.label + ". Artwork by " + card.artist.artist_name + ". Verb " + card.oracle.daily_verb + ".");
    if (options.reveal) {
        var art = document.querySelector(".plate-button");
        if (art) art.scrollIntoView({ block: "nearest" });
    }
}

function clearCard() {
    state.cardCode = "";
    state.suit = "";
    state.rank = "";
    state.invalid = false;
    state.sessionNote = "";
    syncChoiceButtons();
    var url = new URL(location.href);
    url.searchParams.delete("card");
    history.replaceState(null, "", url);
    renderOracle();
    announce("Card cleared. Choose a suit and rank.");
}

function syncChoiceButtons() {
    document.querySelectorAll("[data-suit]").forEach(function (button) {
        button.setAttribute("aria-checked", button.getAttribute("data-suit") === state.suit ? "true" : "false");
    });
    if (state.rank) centerRank(state.rank);
    else paintRanks();
}

function trySelection() {
    if (!state.suit || !state.rank) {
        renderOracle();
        return;
    }
    setCard(codeFor(state.suit, state.rank), { reveal: true });
}

function rankShort(rank) {
    if (rank === "Ace") return "A";
    if (rank === "Jack") return "J";
    if (rank === "Queen") return "Q";
    if (rank === "King") return "K";
    return rank;
}

function rankMetrics() {
    var viewport = document.getElementById("rankViewport");
    var width = viewport ? viewport.clientWidth : 0;
    var gap = 6;
    if (!width) return { count: 5, slot: 44, gap: gap };
    var count = Math.floor((width + gap) / 50);
    if (count < 3) count = 3;
    if (count > 7) count = 7;
    return { count: count, slot: (width - gap * (count - 1)) / count, gap: gap };
}

function fillRankTrack(start, count, slot) {
    var track = document.getElementById("rankGroup");
    track.replaceChildren();
    for (var i = 0; i < count; i++) {
        var rank = RANK_ORDER_2026[(start + i) % RANK_ORDER_2026.length];
        var button = el("button", "choice", rankShort(rank));
        button.type = "button";
        button.setAttribute("role", "radio");
        button.setAttribute("data-rank", rank);
        button.setAttribute("aria-checked", rank === state.rank ? "true" : "false");
        button.setAttribute("aria-label", RANK_LABELS_2026[rank]);
        button.style.flex = "0 0 " + slot + "px";
        button.addEventListener("click", function () {
            if (rankSuppressClick || rankSliding) {
                rankSuppressClick = false;
                return;
            }
            state.rank = this.getAttribute("data-rank");
            syncChoiceButtons();
            trySelection(false);
        });
        track.appendChild(button);
    }
}

function paintRanks() {
    var metrics = rankMetrics();
    var track = document.getElementById("rankGroup");
    fillRankTrack(rankOrigin, metrics.count, metrics.slot);
    track.style.transition = "none";
    track.style.transform = "translateX(0)";
}

function centerRank(rank) {
    var index = RANK_ORDER_2026.indexOf(rank);
    if (index < 0) return;
    var count = rankMetrics().count;
    rankOrigin = (index - Math.floor((count - 1) / 2) + RANK_ORDER_2026.length) % RANK_ORDER_2026.length;
    paintRanks();
}

function shiftRanks(direction) {
    if (rankSliding) return;
    var metrics = rankMetrics();
    var distance = metrics.slot + metrics.gap;
    var from = direction > 0 ? rankOrigin : (rankOrigin - 1 + RANK_ORDER_2026.length) % RANK_ORDER_2026.length;
    var track = document.getElementById("rankGroup");
    var token = ++rankSlideToken;
    rankSliding = true;
    fillRankTrack(from, metrics.count + 1, metrics.slot);
    track.style.transition = "none";
    track.style.transform = "translateX(" + (direction > 0 ? 0 : -distance) + "px)";
    requestAnimationFrame(function () {
        requestAnimationFrame(function () {
            if (token !== rankSlideToken) return;
            track.style.transition = "transform 0.28s ease";
            track.style.transform = "translateX(" + (direction > 0 ? -distance : 0) + "px)";
        });
    });
    var finish = function () {
        if (token !== rankSlideToken || !rankSliding) return;
        rankSliding = false;
        rankOrigin = (rankOrigin + direction + RANK_ORDER_2026.length) % RANK_ORDER_2026.length;
        paintRanks();
    };
    track.addEventListener("transitionend", function onEnd(event) {
        if (event.propertyName !== "transform") return;
        track.removeEventListener("transitionend", onEnd);
        finish();
    });
    window.setTimeout(finish, 340);
}

function bindRankCarousel() {
    var track = document.getElementById("rankGroup");
    var viewport = document.getElementById("rankViewport");
    var pointer = null;
    document.getElementById("rankPrev").addEventListener("click", function () { shiftRanks(-1); });
    document.getElementById("rankNext").addEventListener("click", function () { shiftRanks(1); });
    track.addEventListener("keydown", function (event) {
        if (["ArrowRight", "ArrowLeft", "ArrowDown", "ArrowUp"].indexOf(event.key) === -1) return;
        var rank = document.activeElement && document.activeElement.getAttribute("data-rank");
        if (!rank || RANK_ORDER_2026.indexOf(rank) === -1) return;
        event.preventDefault();
        var direction = event.key === "ArrowRight" || event.key === "ArrowDown" ? 1 : -1;
        var next = RANK_ORDER_2026[(RANK_ORDER_2026.indexOf(rank) + direction + RANK_ORDER_2026.length) % RANK_ORDER_2026.length];
        state.rank = next;
        syncChoiceButtons();
        trySelection(false);
        var button = track.querySelector('[data-rank="' + next + '"]');
        if (button) button.focus();
    });
    viewport.addEventListener("pointerdown", function (event) {
        if (rankSliding) return;
        if (event.pointerType === "mouse" && event.button !== 0) return;
        pointer = { id: event.pointerId, x: event.clientX, y: event.clientY, dx: 0 };
    });
    viewport.addEventListener("pointermove", function (event) {
        if (!pointer || pointer.id !== event.pointerId) return;
        pointer.dx = event.clientX - pointer.x;
    });
    function endPointer(event) {
        if (!pointer || pointer.id !== event.pointerId) return;
        var dx = pointer.dx;
        var dy = event.clientY - pointer.y;
        pointer = null;
        if (Math.abs(dx) < 36 || Math.abs(dx) < Math.abs(dy)) return;
        rankSuppressClick = true;
        window.setTimeout(function () { rankSuppressClick = false; }, 400);
        shiftRanks(dx < 0 ? 1 : -1);
    }
    viewport.addEventListener("pointerup", endPointer);
    viewport.addEventListener("pointercancel", function (event) {
        if (!pointer || pointer.id !== event.pointerId) return;
        pointer = null;
    });
    window.addEventListener("resize", function () {
        if (rankSliding) return;
        if (state.rank) centerRank(state.rank);
        else paintRanks();
    });
}

function buildChoices() {
    var suits = document.getElementById("suitGroup");
    Object.keys(SUITS_2026).forEach(function (suit) {
        var button = el("button", "choice", SUITS_2026[suit].symbol + "\uFE0E");
        button.type = "button";
        button.setAttribute("role", "radio");
        button.setAttribute("data-suit", suit);
        button.setAttribute("aria-label", suit);
        button.title = suit;
        button.setAttribute("aria-checked", "false");
        button.addEventListener("click", function () {
            state.suit = suit;
            syncChoiceButtons();
            trySelection(false);
        });
        suits.appendChild(button);
    });
    paintRanks();
    bindRankCarousel();
    arrowGroup(suits);
    var rankFilter = document.getElementById("galleryRank");
    var all = el("option", "", "All ranks");
    all.value = "";
    rankFilter.appendChild(all);
    RANK_ORDER_2026.forEach(function (rank) {
        var option = el("option", "", RANK_LABELS_2026[rank]);
        option.value = rank;
        rankFilter.appendChild(option);
    });
}

function arrowGroup(group) {
    group.addEventListener("keydown", function (event) {
        if (["ArrowRight", "ArrowLeft", "ArrowDown", "ArrowUp"].indexOf(event.key) === -1) return;
        var buttons = Array.prototype.slice.call(group.querySelectorAll("button"));
        var index = buttons.indexOf(document.activeElement);
        if (index === -1) return;
        event.preventDefault();
        var direction = event.key === "ArrowRight" || event.key === "ArrowDown" ? 1 : -1;
        var next = buttons[(index + direction + buttons.length) % buttons.length];
        next.focus();
        next.click();
    });
}

function plateNode(card, interactive) {
    var frame = el("div", "art-frame");
    if (!canShowImage(card.asset)) {
        frame.appendChild(el("p", "withheld", "Image unavailable"));
        return frame;
    }
    var image = document.createElement("img");
    image.className = "art-image";
    image.src = card.asset.image_url;
    image.alt = card.asset.image_alt || (card.label + " by " + card.artist.artist_name);
    if (interactive) image.setAttribute("fetchpriority", "high");
    else image.loading = "lazy";
    image.addEventListener("error", function () {
        frame.replaceChildren(el("p", "withheld", "Image unavailable"));
    });
    frame.appendChild(image);
    return frame;
}

function openViewer(card) {
    state.viewerReturn = document.activeElement;
    var body = document.getElementById("viewerBody");
    body.replaceChildren();
    body.appendChild(plateNode(card, true));
    body.appendChild(el("p", "", card.label + ". Artwork by " + card.artist.artist_name + "."));
    var dialog = document.getElementById("viewer");
    if (typeof dialog.showModal === "function") dialog.showModal();
    else dialog.hidden = false;
    document.getElementById("viewerClose").focus();
}

function actionPair(card) {
    var small = state.capacity === "constrained" || state.capacity === "recovery";
    if (small) {
        return {
            primaryLabel: "A complete smaller action",
            primary: card.oracle.low_capacity_alternative,
            secondaryLabel: "If you have more room",
            secondary: card.oracle.micro_action
        };
    }
    return {
        primaryLabel: "One action",
        primary: card.oracle.micro_action,
        secondaryLabel: "A smaller valid action",
        secondary: card.oracle.low_capacity_alternative
    };
}

function shareCaption(card) {
    var today = localToday();
    var number = dayNumber(today);
    var reflection = state.shareReflection && state.shareReflection.trim();
    var handle = handleFrom(card.artist.social_url || "");
    var lines = [];
    lines.push(number ? "IX:52 — Day " + number : "IX:52");
    lines.push(card.label + " · " + card.oracle.word_of_the_day.toUpperCase());
    lines.push("");
    lines.push("Artwork by " + card.artist.artist_name);
    if (handle) lines.push(handle);
    if (reflection) {
        lines.push("");
        lines.push("Today's reflection: " + reflection);
    }
    if (card.oracle.incantation) {
        lines.push("");
        lines.push('"' + card.oracle.incantation + '"');
    }
    lines.push("");
    lines.push("Bicycle Sari-Sari Code:RED by " + EDITION_2026.instagram_handle);
    lines.push("");
    lines.push("#IX52 #Verbesque #CodeRED");
    lines.push("");
    lines.push("https://ix52.maiba.studio/");
    return lines.join("\n");
}

function cycleDraws() {
    var cycle = activeCycle();
    return cycle && cycle.draws ? cycle.draws : {};
}

function otherDays(code, exceptDate) {
    return Object.keys(cycleDraws()).filter(function (date) {
        return cycleDraws()[date].card_code === code && date !== exceptDate;
    });
}

function renderOracle() {
    var welcome = document.getElementById("welcome");
    var invalid = document.getElementById("invalid");
    var mount = document.getElementById("oracleMount");
    mount.replaceChildren();
    if (!state.cardCode) {
        welcome.hidden = state.invalid;
        invalid.hidden = !state.invalid;
        return;
    }
    welcome.hidden = true;
    invalid.hidden = true;
    var card = getCard(state.cardCode);
    var layout = el("div", "oracle-layout");
    var title = el("h2", "card-title", card.label);
    title.id = "cardTitle";
    layout.appendChild(title);
    var left = el("div", "art-col");
    var opener = el("button", "plate-button");
    opener.type = "button";
    opener.appendChild(plateNode(card, true));
    opener.setAttribute("aria-label", "Enlarge the artwork for " + card.label);
    opener.addEventListener("click", function () { openViewer(card); });
    left.appendChild(opener);
    layout.appendChild(left);

    var right = el("div", "read-col");
    var credit = el("div", "credit");
    credit.appendChild(el("p", "meta", "Artwork by"));
    credit.appendChild(el("p", "artist-name", card.artist.artist_name));
    if (card.artist.social_url) credit.appendChild(socialAnchor(card.artist.social_url));
    if (card.oracle.is_code_red_exclusive) {
        credit.appendChild(el("p", "exclusive", "Code:RED Exclusive"));
        if (card.oracle.exclusive_title) credit.appendChild(el("p", "fine", card.oracle.exclusive_title));
    }
    right.appendChild(credit);
    right.appendChild(el("p", "verb", card.oracle.daily_verb));
    right.appendChild(el("p", "archetype", card.archetype));

    var steps = el("div", "steps");
    steps.setAttribute("role", "tablist");
    steps.setAttribute("aria-label", "Daily practice");
    PRACTICE_STEPS_2026.forEach(function (step) {
        var button = el("button", "step", step.label);
        button.type = "button";
        button.setAttribute("role", "tab");
        button.setAttribute("aria-selected", state.step === step.id ? "true" : "false");
        button.addEventListener("click", function () {
            var y = window.scrollY;
            state.step = step.id;
            var nextHash = step.id === "body" ? "#body" : "#oracle";
            if ((location.hash || "#oracle") !== nextHash || location.pathname.replace(/\/$/, "").endsWith("/body")) {
                history.replaceState(null, "", location.pathname.replace(/\/body\/?$/, "/") + location.search + nextHash);
            }
            renderOracle();
            window.scrollTo(0, y);
        });
        steps.appendChild(button);
    });
    steps.addEventListener("keydown", function (event) {
        if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
        var buttons = Array.prototype.slice.call(steps.querySelectorAll("[role='tab']"));
        var index = buttons.indexOf(document.activeElement);
        if (index < 0) return;
        event.preventDefault();
        var next = buttons[(index + (event.key === "ArrowRight" ? 1 : buttons.length - 1)) % buttons.length];
        next.focus();
        next.click();
    });
    right.appendChild(steps);

    var stepMeta = PRACTICE_STEPS_2026.filter(function (step) { return step.id === state.step; })[0];
    var panel = el("div", "panel");
    panel.setAttribute("role", "tabpanel");
    panel.appendChild(el("h3", "prompt", stepMeta.prompt));
    panel.appendChild(stepBody(card, state.step));
    right.appendChild(panel);

    var color = el("div", "swatch-row");
    color.appendChild(el("span", "meta", "Day’s color"));
    var swatch = el("span", "swatch");
    swatch.style.background = card.suitMeta.color_hex;
    swatch.setAttribute("role", "img");
    swatch.setAttribute("aria-label", card.suitMeta.color_name);
    color.appendChild(swatch);
    color.appendChild(el("span", "", card.suitMeta.color_name));
    right.appendChild(color);
    right.appendChild(el("p", "fine", "Edition theme. Not sampled from the artwork."));

    var share = el("div", "panel");
    share.appendChild(el("h3", "", "Share the Day"));
    var reflection = document.createElement("textarea");
    reflection.value = state.shareReflection || "";
    reflection.setAttribute("aria-label", "Reflection for the caption");
    reflection.placeholder = "Optional reflection for the caption";
    reflection.addEventListener("input", function () {
        state.shareReflection = reflection.value;
        preview.textContent = shareCaption(card);
    });
    share.appendChild(reflection);
    var preview = el("pre", "note");
    preview.textContent = shareCaption(card);
    share.appendChild(preview);
    var shareActions = el("div", "actions");
    var copyShare = el("button", "solid", "Copy caption");
    copyShare.type = "button";
    copyShare.addEventListener("click", function () { copyText(shareCaption(card)); });
    shareActions.appendChild(copyShare);
    if (navigator.share) {
        var nativeShare = el("button", "ghost", "Share");
        nativeShare.type = "button";
        nativeShare.addEventListener("click", function () {
            navigator.share({ text: shareCaption(card) }).catch(function () {});
        });
        shareActions.appendChild(nativeShare);
    }
    share.appendChild(shareActions);
    right.appendChild(share);

    var record = recordPanel(card);
    right.appendChild(record);
    layout.appendChild(right);
    mount.appendChild(layout);
    requestAnimationFrame(function () { revealStep(steps); });
}

function stepBody(card, step) {
    var wrap = el("div");
    var oracle = card.oracle;
    if (step === "sense") {
        wrap.appendChild(el("p", "", oracle.artist_observation_prompt));
    }
    if (step === "choose") {
        wrap.appendChild(el("p", "", oracle.intention_cue));
    }
    if (step === "enact") {
        if (state.capacity === "recovery") wrap.appendChild(el("p", "callout", "Rest may be the action."));
        wrap.appendChild(el("p", "", oracle.oracle_text));
        wrap.appendChild(el("h3", "", "Intention"));
        wrap.appendChild(el("p", "", oracle.incantation));
        var pair = actionPair(card);
        wrap.appendChild(el("h3", "", pair.primaryLabel));
        wrap.appendChild(el("p", "", pair.primary));
        wrap.appendChild(el("h3", "", pair.secondaryLabel));
        wrap.appendChild(el("p", "", pair.secondary));
        var actions = el("div", "actions");
        actions.appendChild(copyButton("Copy intention", oracle.incantation));
        actions.appendChild(copyButton("Copy action", pair.primary));
        wrap.appendChild(actions);
    }
    if (step === "restore") {
        wrap.appendChild(el("p", "", oracle.restoration_cue));
        wrap.appendChild(el("p", "", oracle.capacity_note));
        wrap.appendChild(capacityControl());
    }
    if (step === "body") {
        wrap.appendChild(bodyPanel(card));
    }
    if (step === "renew") {
        wrap.appendChild(el("p", "", oracle.journal_prompt));
        var field = document.createElement("textarea");
        field.value = state.sessionNote;
        field.setAttribute("aria-label", "Private note");
        field.placeholder = "Optional note. It stays on this device.";
        field.addEventListener("input", function () {
            state.sessionNote = field.value;
            store.notes[card.code] = field.value;
            var cycle = activeCycle();
            if (cycle) {
                cycle.notes = cycle.notes || {};
                cycle.notes[card.code] = field.value;
            }
            saveStore();
        });
        wrap.appendChild(field);
        var close = el("button", "solid", "Close today’s practice");
        close.type = "button";
        close.addEventListener("click", function () {
            var today = localToday();
            var draws = cycleDraws();
            state.closedReading = true;
            if (draws[today] && draws[today].card_code) {
                draws[today].closed = true;
                saveStore();
            }
            toast("Closed");
            var y = window.scrollY;
            renderOracle();
            window.scrollTo(0, y);
        });
        wrap.appendChild(close);
        var word = el("p", "");
        word.appendChild(el("strong", "", oracle.word_of_the_day + ". "));
        word.appendChild(document.createTextNode(oracle.word_meaning));
        wrap.appendChild(word);
        var learn = el("p", "");
        learn.appendChild(document.createTextNode(oracle.learning_note + " "));
        var source = el("a", "", oracle.learning_source_name);
        source.href = oracle.learning_source;
        source.target = "_blank";
        source.rel = "noopener noreferrer";
        learn.appendChild(source);
        wrap.appendChild(learn);
    }
    return wrap;
}

function revealStep(steps) {
    var selectedTab = steps.querySelector("[aria-selected='true']");
    if (!selectedTab) return;
    var delta = selectedTab.getBoundingClientRect().left - steps.getBoundingClientRect().left;
    if (delta < 0) steps.scrollLeft += delta;
    else if (delta + selectedTab.offsetWidth > steps.clientWidth) steps.scrollLeft += delta + selectedTab.offsetWidth - steps.clientWidth;
}

function copyButton(label, text) {
    var button = el("button", "ghost", label);
    button.type = "button";
    button.addEventListener("click", function () { copyText(text); });
    return button;
}

var bodyClock = { timer: 0, left: 0, running: false, key: "" };

function bodyFor(code) {
    return (typeof BODY_2026 === "undefined" ? [] : BODY_2026).filter(function (item) {
        return item.card_code === code;
    })[0];
}

function bodyCompletion(code) {
    var today = localToday();
    var cycle = activeCycle();
    if (cycle && cycle.draws[today] && cycle.draws[today].card_code === code) {
        if (!cycle.draws[today].body) cycle.draws[today].body = { physical: false, mental: false };
        return cycle.draws[today].body;
    }
    store.body = store.body || {};
    var key = today + ":" + code;
    if (!store.body[key]) store.body[key] = { physical: false, mental: false };
    return store.body[key];
}

function stopBodyClock() {
    if (bodyClock.timer) window.clearInterval(bodyClock.timer);
    bodyClock.timer = 0;
    bodyClock.running = false;
}

function clockText(left) {
    var minutes = Math.floor(left / 60);
    var seconds = left % 60;
    return minutes + ":" + (seconds < 10 ? "0" : "") + seconds;
}

function paintBodyClock() {
    var node = document.getElementById("bodyClock");
    if (node) node.textContent = clockText(bodyClock.left);
    var guide = document.getElementById("breathGuide");
    if (guide) guide.classList.toggle("is-on", bodyClock.running);
}

function blockMinutes(list) {
    return (list || []).reduce(function (total, item) { return total + (item.minutes || 0); }, 0);
}

function doseLine(item) {
    var parts = [];
    if (item.sets && item.reps) parts.push(item.sets + " × " + item.reps + " reps");
    else if (item.sets && item.durationSeconds) parts.push(item.sets + " × " + item.durationSeconds + " sec");
    else if (item.durationMinutes) parts.push(item.durationMinutes + " min");
    else if (item.minutes) parts.push(item.minutes + " min");
    if (item.restSeconds) parts.push(item.restSeconds + " sec rest");
    return parts.join(" · ");
}

function exerciseNode(item, done, key) {
    var block = el("div", "exercise");
    block.appendChild(el("strong", "", item.name));
    block.appendChild(el("p", "fine", doseLine(item)));
    var details = document.createElement("details");
    var summary = document.createElement("summary");
    summary.textContent = "View instructions";
    details.appendChild(summary);
    var list = document.createElement("ol");
    (item.instructions || []).forEach(function (line) { list.appendChild(el("li", "", line)); });
    details.appendChild(list);
    if (item.easierAlternative) details.appendChild(el("p", "", "Easier: " + item.easierAlternative));
    block.appendChild(details);
    var label = el("label", "check-line");
    var box = document.createElement("input");
    box.type = "checkbox";
    done.items = done.items || {};
    box.checked = Boolean(done.items[key]);
    box.addEventListener("change", function () {
        done.items[key] = box.checked;
        saveStore();
    });
    label.appendChild(box);
    label.appendChild(document.createTextNode(" Done"));
    block.appendChild(label);
    return block;
}

function bodyPanel(card) {
    var wrap = el("div");
    var routine = bodyFor(card.code);
    if (!routine) {
        wrap.appendChild(el("p", "", "This card has no Body & Mind routine."));
        return wrap;
    }
    var variant = routine.capacity_variants[state.capacity] || routine.capacity_variants.ordinary;
    var clockKey = card.code + ":" + state.capacity;
    if (bodyClock.key !== clockKey) {
        stopBodyClock();
        bodyClock.key = clockKey;
        bodyClock.left = variant.total_minutes * 60;
    }
    var mode = CAPACITY_MODES_2026.filter(function (item) { return item.id === state.capacity; })[0];
    wrap.appendChild(el("p", "fine", "Choose movements that suit your body and adjust or stop if needed."));
    wrap.appendChild(el("p", "", "Selected capacity: " + mode.label + ". Total time: " + variant.total_minutes + " minutes."));
    wrap.appendChild(capacityControl());
    if (variant.optional) wrap.appendChild(el("p", "", "Optional. You can stop or skip this, and the day is not missed."));
    var physicalMinutes = blockMinutes(variant.warmup) + blockMinutes(variant.physical) + blockMinutes(variant.cooldown);
    var mentalMinutes = blockMinutes(variant.mental);
    var grid = el("div", "body-grid");
    grid.appendChild(movementColumn(routine, variant, physicalMinutes));
    grid.appendChild(mentalColumn(routine, variant, mentalMinutes));
    wrap.appendChild(grid);
    wrap.appendChild(bodyTimer(variant));
    return wrap;
}

function movementColumn(routine, variant, minutes) {
    var panel = el("section", "panel");
    panel.appendChild(el("p", "meta", "Physical · " + minutes + " min"));
    panel.appendChild(el("h3", "", routine.physical_title));
    var done = bodyCompletion(state.cardCode);
    [["Warm-up", variant.warmup], ["Main", variant.physical], ["Cool-down", variant.cooldown]].forEach(function (group) {
        if (!group[1] || !group[1].length) return;
        panel.appendChild(el("p", "meta", group[0]));
        group[1].forEach(function (item, index) {
            panel.appendChild(exerciseNode(item, done, group[0] + ":" + index + ":" + item.name));
        });
    });
    panel.appendChild(sectionCheck(done, "physical", "Mark physical done"));
    return panel;
}

function mentalColumn(routine, variant, minutes) {
    var panel = el("section", "panel");
    panel.appendChild(el("p", "meta", "Mental · " + minutes + " min"));
    panel.appendChild(el("h3", "", routine.mental_title));
    var paced = variant.mental.some(function (item) {
        return /4 seconds/.test((item.instructions || []).join(" ")) && /6 seconds/.test((item.instructions || []).join(" "));
    });
    if (paced) {
        var guide = el("div", "breath-guide");
        guide.id = "breathGuide";
        guide.setAttribute("aria-hidden", "true");
        panel.appendChild(guide);
        panel.appendChild(el("p", "fine", "The circle expands for about 4 seconds and settles for about 6 while the timer runs."));
    }
    var done = bodyCompletion(state.cardCode);
    variant.mental.forEach(function (item, index) {
        panel.appendChild(exerciseNode(item, done, "Mental:" + index + ":" + item.name));
    });
    panel.appendChild(sectionCheck(done, "mental", "Mark mental done"));
    return panel;
}

function sectionCheck(done, kind, text) {
    var label = el("label", "check-line");
    var box = document.createElement("input");
    box.type = "checkbox";
    box.checked = Boolean(done[kind]);
    box.addEventListener("change", function () {
        done[kind] = box.checked;
        saveStore();
    });
    label.appendChild(box);
    label.appendChild(document.createTextNode(" " + text));
    return label;
}

function bodyTimer(variant) {
    var timer = el("div", "panel body-timer");
    timer.appendChild(el("h3", "", "Optional timer"));
    var clock = el("p", "body-clock", "");
    clock.id = "bodyClock";
    clock.textContent = clockText(bodyClock.left);
    timer.appendChild(clock);
    var actions = el("div", "actions");
    actions.appendChild(bodyClockButton("Start", function () { runBodyClock(variant, true); }));
    actions.appendChild(bodyClockButton("Pause", function () { stopBodyClock(); paintBodyClock(); }));
    actions.appendChild(bodyClockButton("Resume", function () { runBodyClock(variant, false); }));
    actions.appendChild(bodyClockButton("Finish", function () {
        stopBodyClock();
        bodyClock.left = 0;
        paintBodyClock();
        var note = document.getElementById("bodyClockNote");
        if (note) note.textContent = "Stopped. Nothing else is required.";
    }));
    timer.appendChild(actions);
    var note = el("p", "fine", "");
    note.id = "bodyClockNote";
    timer.appendChild(note);
    return timer;
}

function runBodyClock(variant, fromStart) {
    if (bodyClock.running) return;
    if (fromStart || bodyClock.left <= 0) bodyClock.left = variant.total_minutes * 60;
    bodyClock.running = true;
    paintBodyClock();
    bodyClock.timer = window.setInterval(function () {
        if (bodyClock.left > 0) bodyClock.left -= 1;
        paintBodyClock();
        if (bodyClock.left <= 0) {
            stopBodyClock();
            paintBodyClock();
            var note = document.getElementById("bodyClockNote");
            if (note) note.textContent = "The time you set is over.";
        }
    }, 1000);
}

function bodyClockButton(label, onClick) {
    var button = el("button", "ghost", label);
    button.type = "button";
    button.addEventListener("click", onClick);
    return button;
}

function capacityControl() {
    var group = el("div", "choice-row");
    group.setAttribute("role", "radiogroup");
    group.setAttribute("aria-label", "Capacity");
    CAPACITY_MODES_2026.forEach(function (mode) {
        var button = el("button", "choice", mode.label);
        button.type = "button";
        button.setAttribute("role", "radio");
        button.setAttribute("aria-checked", state.capacity === mode.id ? "true" : "false");
        button.addEventListener("click", function () {
            var y = window.scrollY;
            state.capacity = mode.id;
            store.capacity = mode.id;
            saveStore();
            renderOracle();
            window.scrollTo(0, y);
            if (currentView() === "practice") renderPractice();
        });
        group.appendChild(button);
    });
    var note = CAPACITY_MODES_2026.filter(function (mode) { return mode.id === state.capacity; })[0];
    var wrap = el("div");
    wrap.appendChild(el("p", "meta", "Capacity"));
    wrap.appendChild(group);
    wrap.appendChild(el("p", "", note.note));
    return wrap;
}

function startCycle(start) {
    var id = "c" + Date.now();
    store.cycles[id] = { id: id, start: start, created: localToday(), draws: {}, notes: {} };
    store.activeCycleId = id;
    saveStore();
}

function recordDraw(card, date) {
    var cycle = activeCycle();
    if (!cycle) return;
    var existing = cycle.draws[date];
    if (existing && existing.card_code && existing.card_code !== card.code) {
        if (!window.confirm("Replace the card already recorded for " + formatDate(date) + "?")) return;
    }
    cycle.draws[date] = {
        card_code: card.code,
        capacity: state.capacity,
        closed: existing ? Boolean(existing.closed) : false,
        body: existing && existing.body ? existing.body : { physical: false, mental: false }
    };
    saveStore();
    toast("Recorded");
}

function recordPanel(card) {
    var panel = el("div", "panel");
    panel.appendChild(el("h3", "", "Record this draw"));
    var cycle = activeCycle();
    var today = localToday();
    if (!cycle) {
        panel.appendChild(el("p", "", "Start a practice when you want these draws kept."));
        var begin = el("a", "", "Begin your IX:52");
        begin.href = "#practice";
        panel.appendChild(begin);
        return panel;
    }
    var number = dayNumber(today);
    if (today < cycle.start) {
        panel.appendChild(el("p", "", "Your practice begins " + formatDate(cycle.start) + "."));
        return panel;
    }
    if (!number) {
        panel.appendChild(el("p", "", "This cycle has finished. You can start another from the practice page."));
        return panel;
    }
    panel.appendChild(el("p", "", "Day " + number + " of 52 · " + formatDate(today)));
    var button = el("button", "solid", cycle.draws[today] ? "Update today" : "Record for today");
    button.type = "button";
    button.addEventListener("click", function () {
        recordDraw(card, today);
        var y = window.scrollY;
        renderOracle();
        window.scrollTo(0, y);
    });
    panel.appendChild(button);
    return panel;
}

function statusFor(date) {
    var cycle = activeCycle();
    var today = localToday();
    var draw = cycle && cycle.draws[date];
    if (draw && draw.card_code) return "Recorded";
    if (date === today) return "Current day";
    if (date > today) return "Upcoming";
    return "Not recorded";
}

function renderGallery() {
    var suit = document.getElementById("gallerySuit").value;
    var rank = document.getElementById("galleryRank").value;
    var query = document.getElementById("gallerySearch").value.trim().toLowerCase();
    var exclusive = document.getElementById("galleryExclusive").checked;
    var grid = document.getElementById("galleryGrid");
    grid.replaceChildren();
    var count = 0;
    ORACLE_2026.forEach(function (oracle) {
        var card = getCard(oracle.card_code);
        if (suit && card.suit !== suit) return;
        if (rank && card.rank !== rank) return;
        if (exclusive && !oracle.is_code_red_exclusive) return;
        if (query && card.artist.artist_name.toLowerCase().indexOf(query) === -1) return;
        count += 1;
        var tile = el("button", "tile");
        tile.type = "button";
        tile.appendChild(plateNode(card, false));
        var caption = el("div", "tile-caption");
        caption.appendChild(el("strong", "", card.label));
        caption.appendChild(el("div", "", card.artist.artist_name));
        if (oracle.is_code_red_exclusive) caption.appendChild(el("div", "exclusive", "Code:RED exclusive"));
        tile.appendChild(caption);
        tile.addEventListener("click", function () {
            setCard(card.code, { reveal: true });
            location.hash = "oracle";
        });
        grid.appendChild(tile);
    });
    document.getElementById("galleryEmpty").hidden = count !== 0;
    renderBeyond();
}

function renderBeyond() {
    var mount = document.getElementById("beyond");
    mount.replaceChildren();
    mount.appendChild(el("h2", "", "Beyond the fifty-two"));
    mount.appendChild(el("p", "", "Jokers and packaging sit outside the 52 practice days. Jade Suayan made both the box and the card back."));
    ARTISTS_2026.filter(function (artist) { return artist.role === "beyond"; }).forEach(function (artist) {
        var block = el("section", "artist-spot");
        var heading = el("h3", "", artist.artist_name);
        block.appendChild(heading);
        if (artist.social_url) block.appendChild(socialAnchor(artist.social_url));
        var grid = el("div", "gallery beyond-grid");
        ASSETS_2026.filter(function (asset) { return asset.artist_id === artist.artist_id; }).forEach(function (asset) {
            var tile = el("article", "tile");
            var frame = el("div", "art-frame");
            if (canShowImage(asset)) {
                var image = document.createElement("img");
                image.className = "art-image";
                image.src = asset.image_url;
                image.alt = asset.image_alt;
                image.loading = "lazy";
                image.addEventListener("error", function () {
                    frame.replaceChildren(el("p", "withheld", "Image unavailable"));
                });
                frame.appendChild(image);
            } else frame.appendChild(el("p", "withheld", "Image unavailable"));
            tile.appendChild(frame);
            var caption = el("div", "tile-caption");
            caption.appendChild(el("strong", "", asset.image_asset_type === "box" ? "Box" : asset.image_asset_type === "card-back" ? "Card back" : "Joker"));
            tile.appendChild(caption);
            grid.appendChild(tile);
        });
        block.appendChild(grid);
        mount.appendChild(block);
    });
}

function renderPractice() {
    var mount = document.getElementById("practiceMount");
    mount.replaceChildren();
    var today = localToday();
    var cycle = activeCycle();
    var banner = el("div", "panel");
    if (!cycle) {
        banner.appendChild(el("h2", "", "Begin your IX:52"));
        banner.appendChild(el("p", "", "The deck is open now. Recording starts on the day you choose."));
        var todayButton = el("button", "solid", "Start today");
        todayButton.type = "button";
        todayButton.addEventListener("click", function () {
            startCycle(localToday());
            renderPractice();
        });
        banner.appendChild(todayButton);
        var dateField = document.createElement("input");
        dateField.type = "date";
        dateField.value = localToday();
        dateField.setAttribute("aria-label", "Practice start date");
        banner.appendChild(dateField);
        var choose = el("button", "ghost", "Choose this date");
        choose.type = "button";
        choose.addEventListener("click", function () {
            if (!dateField.value) return;
            startCycle(dateField.value);
            renderPractice();
        });
        banner.appendChild(choose);
        mount.appendChild(banner);
    } else {
        var number = dayNumber(today);
        var recordedCount = Object.keys(cycle.draws).filter(function (date) {
            return cycle.draws[date].card_code;
        }).length;
        var summary = el("p", "progress");
        if (today < cycle.start) summary.textContent = "Begins " + formatDate(cycle.start) + ".";
        else if (number) summary.textContent = "Day " + number + " of 52 · " + recordedCount + (recordedCount === 1 ? " draw recorded" : " draws recorded") + " · Next: Day " + Math.min(number + 1, 52);
        else summary.textContent = "Day 52 was " + formatDate(addDays(cycle.start, 51)) + ". " + recordedCount + " draws recorded.";
        banner.appendChild(summary);
        if (state.cardCode) {
            var openCard = getCard(state.cardCode);
            var jump = el("a", "", "Continue with " + openCard.label);
            jump.href = "#oracle";
            banner.appendChild(jump);
        }
        banner.appendChild(capacityControl());
        mount.appendChild(banner);

        mount.appendChild(el("h2", "", "Fifty-two days"));
        var calendar = el("div", "calendar");
        for (var index = 0; index < 52; index += 1) {
            var date = addDays(cycle.start, index);
            var cell = el("button", "day");
            cell.type = "button";
            cell.appendChild(el("strong", "", String(index + 1)));
            cell.setAttribute("aria-label", "Day " + (index + 1) + ", " + formatDate(date) + ", " + statusFor(date));
            if (cycle.draws[date] && cycle.draws[date].card_code) cell.classList.add("is-recorded");
            if (date === today) cell.classList.add("is-today");
            if (date > today) cell.classList.add("is-upcoming");
            cell.addEventListener("click", function (chosen) {
                return function () { showPracticeDay(chosen); };
            }(date));
            calendar.appendChild(cell);
        }
        mount.appendChild(calendar);
        var detail = el("div", "panel");
        detail.id = "practiceDetail";
        mount.appendChild(detail);
        if (state.practiceDate) showPracticeDay(state.practiceDate);
        banner.appendChild(el("p", "fine", "Optional epilogue: " + formatDate(addDays(cycle.start, 52)) + "."));

        var settings = el("div", "panel");
        settings.appendChild(el("h2", "", "Practice dates"));
        settings.appendChild(el("p", "", "Started " + formatDate(cycle.start) + ". A new start keeps this cycle and opens another."));
        var nextDate = document.createElement("input");
        nextDate.type = "date";
        nextDate.value = cycle.start;
        nextDate.setAttribute("aria-label", "New start date");
        settings.appendChild(nextDate);
        var change = el("button", "ghost", "Start another cycle");
        change.type = "button";
        change.addEventListener("click", function () {
            if (!nextDate.value) return;
            var hasDraws = Object.keys(cycle.draws).some(function (date) { return cycle.draws[date].card_code; });
            if (hasDraws && !window.confirm("Keep this cycle and start a new one on " + formatDate(nextDate.value) + "? Saved draws stay in the previous cycle.")) return;
            if (!hasDraws) {
                cycle.start = nextDate.value;
                saveStore();
            } else startCycle(nextDate.value);
            state.practiceDate = "";
            renderPractice();
        });
        settings.appendChild(change);
        mount.appendChild(settings);
    }

    var privacy = el("div", "panel");
    privacy.appendChild(el("h2", "", "On this device"));
    privacy.appendChild(el("p", "", "Draws and notes stay in this browser. Export saves a JSON file. Import backup restores it here. Delete removes the saved cycles from this device."));
    var row = el("div", "actions");
    var exportButton = el("button", "ghost", "Export");
    exportButton.type = "button";
    exportButton.addEventListener("click", exportData);
    var deleteButton = el("button", "ghost", "Delete saved practice");
    deleteButton.type = "button";
    deleteButton.addEventListener("click", function () {
        if (!window.confirm("Delete saved cycles and notes from this browser?")) return;
        localStorage.removeItem(STORE_KEY);
        store = { version: 2, notes: {}, cycles: {}, theme: store.theme, capacity: store.capacity };
        state.sessionNote = "";
        state.practiceDate = "";
        saveStore();
        toast("Deleted");
        renderPractice();
    });
    row.appendChild(exportButton);
    row.appendChild(importControl(privacy));
    row.appendChild(deleteButton);
    privacy.appendChild(row);
    mount.appendChild(privacy);
}

function showPracticeDay(date) {
    state.practiceDate = date;
    var detail = document.getElementById("practiceDetail");
    if (!detail) return;
    var cycle = activeCycle();
    detail.replaceChildren();
    var number = practiceDayNumber(cycle.start, date);
    detail.appendChild(el("h3", "", "Day " + number + " · " + formatDate(date)));
    detail.appendChild(el("p", "", statusFor(date)));
    var draw = cycle.draws[date];
    if (draw && draw.card_code && getCard(draw.card_code)) {
        var recorded = getCard(draw.card_code);
        detail.appendChild(el("p", "", recorded.label + " · " + recorded.artist.artist_name + " · " + recorded.oracle.daily_verb));
    }
    if (date <= localToday() && state.cardCode) {
        var card = getCard(state.cardCode);
        var button = el("button", "solid", "Record " + card.label + " for this day");
        button.type = "button";
        button.addEventListener("click", function () {
            recordDraw(card, date);
            renderPractice();
            showPracticeDay(date);
        });
        detail.appendChild(button);
    }
}

function readPracticeBackup(text) {
    function check(ok) {
        if (!ok) throw new Error("Invalid practice");
    }
    function record(value) {
        check(value && typeof value === "object" && !Array.isArray(value));
        return value;
    }
    function date(key) {
        check(typeof key === "string" && /^\d{4}-\d\d-\d\d$/.test(key) &&
            new Date(key + "T00:00:00Z").toISOString().slice(0, 10) === key);
    }
    function card(code) {
        check(typeof code === "string" && Object.hasOwn(oracleByCode, code));
    }
    function notes(map) {
        Object.entries(record(map)).forEach(function (pair) {
            card(pair[0]);
            check(typeof pair[1] === "string");
        });
    }
    function body(progress) {
        record(progress);
        check(typeof progress.physical === "boolean" && typeof progress.mental === "boolean");
        if (progress.items !== undefined) {
            Object.entries(record(progress.items)).forEach(function (pair) {
                check(typeof pair[0] === "string" && typeof pair[1] === "boolean");
            });
        }
    }
    function capacity(value) {
        check(value === undefined || CAPACITY_MODES_2026.some(function (mode) { return mode.id === value; }));
    }
    var data = record(JSON.parse(text.replace(/^\uFEFF/, ""), function (key, value) {
        check(["__proto__", "constructor", "prototype"].indexOf(key) === -1);
        return value;
    }));
    if (data.version === undefined || data.version === 1) {
        check(data.cycles === undefined && Object.keys(record(data.draws)).length);
        var id = "legacy-2026-11-17";
        data.cycles = {};
        data.cycles[id] = {
            id: id,
            start: "2026-11-17",
            created: "2026-11-17",
            draws: data.draws,
            notes: data.notes || {}
        };
        if (data.notes === undefined) data.notes = {};
        data.activeCycleId = id;
        data.version = 2;
        delete data.draws;
    }
    check(data.version === 2 && data.draws === undefined);
    capacity(data.capacity);
    if (data.notes === undefined) data.notes = {};
    notes(data.notes);
    Object.entries(record(data.body === undefined ? {} : data.body)).forEach(function (pair) {
        var parts = pair[0].split(":");
        check(parts.length === 2);
        date(parts[0]);
        card(parts[1]);
        body(pair[1]);
    });
    var ids = Object.keys(record(data.cycles));
    check(ids.length && typeof data.activeCycleId === "string" && ids.indexOf(data.activeCycleId) !== -1);
    ids.forEach(function (id) {
        var cycle = record(data.cycles[id]);
        check(id && cycle.id === id);
        date(cycle.start);
        if (cycle.notes === undefined) cycle.notes = {};
        notes(cycle.notes);
        Object.entries(record(cycle.draws)).forEach(function (pair) {
            date(pair[0]);
            var draw = record(pair[1]);
            card(draw.card_code);
            capacity(draw.capacity);
            if (draw.closed !== undefined) check(typeof draw.closed === "boolean");
            if (draw.body !== undefined) body(draw.body);
        });
    });
    return data;
}

function importControl(panel) {
    var picker = el("input");
    picker.type = "file";
    picker.accept = ".json,application/json,text/json";
    picker.className = "import-file";
    picker.setAttribute("aria-label", "Choose an IX:52 practice backup");
    var message = el("p", "fine", "");
    message.setAttribute("role", "status");
    panel.appendChild(picker);
    panel.appendChild(message);
    var button = el("label", "ghost import-button", "Import backup");
    button.appendChild(picker);
    button.addEventListener("click", function () {
        picker.value = "";
    });
    picker.addEventListener("change", function () {
        var file = picker.files && picker.files[0];
        if (!file) return;
        var reader = new FileReader();
        reader.onload = function () {
            var data;
            try {
                data = readPracticeBackup(String(reader.result || ""));
            } catch (error) {
                message.textContent = "Choose an IX:52 Oracle practice JSON with a saved cycle. Nothing changed.";
                return;
            }
            if (!panel.isConnected) return;
            var cycle = data.cycles[data.activeCycleId];
            var summary = "Start date " + cycle.start + "\nRecorded draws in active cycle: " +
                Object.keys(cycle.draws).length + "\nSaved cycles: " + Object.keys(data.cycles).length;
            if (!window.confirm(summary + "\n\nRestore this backup? This replaces practice data on this device. Cancel to export your current practice first.")) {
                message.textContent = "Import canceled.";
                return;
            }
            try {
                localStorage.setItem(STORE_KEY, JSON.stringify(data));
            } catch (error) {
                message.textContent = "Could not save. Check available storage and try again. Nothing changed.";
                return;
            }
            window.location.reload();
        };
        reader.onerror = function () {
            message.textContent = "Choose an IX:52 Oracle practice JSON with a saved cycle. Nothing changed.";
        };
        reader.readAsText(file);
    });
    return button;
}

function exportData() {
    var blob = new Blob([JSON.stringify(store, null, 2)], { type: "application/json" });
    var url = URL.createObjectURL(blob);
    var link = el("a", "", "");
    link.href = url;
    link.download = "ix52-2026-practice.json";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
}

function applyTheme(theme) {
    var next = theme === "dark" ? "dark" : "light";
    document.body.setAttribute("data-theme", next);
    document.getElementById("themeLight").setAttribute("aria-pressed", next === "light" ? "true" : "false");
    document.getElementById("themeDark").setAttribute("aria-pressed", next === "dark" ? "true" : "false");
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", next === "dark" ? "#121110" : "#F5F2EB");
    store.theme = next;
}

function init() {
    applyDeck();
    state.capacity = store.capacity || "ordinary";
    state.saveLocal = Boolean(store.saveLocal);
    applyTheme(store.theme || "light");
    buildChoices();
    var requested = new URLSearchParams(location.search).get("card");
    if (requested) setCard(requested, { focus: false });
    else renderOracle();
    showView(currentView());
    document.getElementById("randomBtn").addEventListener("click", function () {
        var index = Math.floor(Math.random() * ORACLE_2026.length);
        setCard(ORACLE_2026[index].card_code, { reveal: true });
    });
    document.getElementById("clearBtn").addEventListener("click", clearCard);
    document.getElementById("navToggle").addEventListener("click", function () {
        var nav = document.getElementById("siteNav");
        var open = !nav.classList.contains("is-open");
        nav.classList.toggle("is-open", open);
        this.setAttribute("aria-expanded", open ? "true" : "false");
    });
    document.querySelectorAll("[data-theme-choice]").forEach(function (button) {
        button.addEventListener("click", function () {
            applyTheme(button.getAttribute("data-theme-choice"));
            saveStore();
        });
    });
    ["gallerySearch", "gallerySuit", "galleryRank", "galleryExclusive"].forEach(function (id) {
        document.getElementById(id).addEventListener("input", renderGallery);
        document.getElementById(id).addEventListener("change", renderGallery);
    });
    document.getElementById("viewerClose").addEventListener("click", function () {
        var dialog = document.getElementById("viewer");
        if (typeof dialog.close === "function" && dialog.open) dialog.close();
        else dialog.hidden = true;
        if (state.viewerReturn && state.viewerReturn.focus) state.viewerReturn.focus();
    });
    var filterToggle = document.getElementById("filterToggle");
    if (filterToggle) {
        filterToggle.addEventListener("click", function () {
            var more = document.getElementById("filterMore");
            var open = !more.classList.contains("is-open");
            more.classList.toggle("is-open", open);
            filterToggle.setAttribute("aria-expanded", open ? "true" : "false");
        });
    }
    var navClose = document.getElementById("navClose");
    if (navClose) {
        navClose.addEventListener("click", function () {
            document.getElementById("siteNav").classList.remove("is-open");
            document.getElementById("navToggle").setAttribute("aria-expanded", "false");
            document.getElementById("navToggle").focus();
        });
    }
    window.addEventListener("hashchange", function () { showView(currentView()); });
    window.addEventListener("resize", function () {
        var steps = document.querySelector(".steps");
        if (steps) revealStep(steps);
    });
}

init();
