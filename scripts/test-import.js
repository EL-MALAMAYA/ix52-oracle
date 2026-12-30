"use strict";

var fs = require("fs");
var path = require("path");
var vm = require("vm");

var root = path.join(__dirname, "..");

function load(relative, names) {
    var code = fs.readFileSync(path.join(root, relative), "utf8");
    var context = { console: console };
    vm.createContext(context);
    vm.runInContext(code + "\n" + names.map(function (name) {
        return "this." + name + " = " + name + ";";
    }).join("\n"), context);
    return context;
}

var oracle = load("data/editions/2026/oracle.js", ["ORACLE_2026"]).ORACLE_2026;
var meta = load("data/editions/2026/meta.js", ["CAPACITY_MODES_2026"]);
var app = fs.readFileSync(path.join(root, "app.js"), "utf8");
var start = app.indexOf("function readPracticeBackup");
var end = app.indexOf("function importControl");
if (start === -1 || end === -1) throw new Error("Import reader is missing from app.js");

var sandbox = {
    oracleByCode: {},
    CAPACITY_MODES_2026: meta.CAPACITY_MODES_2026
};
oracle.forEach(function (card) { sandbox.oracleByCode[card.card_code] = card; });
vm.createContext(sandbox);
vm.runInContext(app.slice(start, end) + "\nthis.readPracticeBackup = readPracticeBackup;", sandbox);

var failures = [];
function assert(name, ok) {
    if (!ok) failures.push(name);
}

var sample = {
    version: 2,
    theme: "dark",
    capacity: "constrained",
    notes: { clubs_6: "A private note." },
    body: {
        "2026-11-18:hearts_ace": { physical: true, mental: false, items: { "Main:0:Chair squats": true } }
    },
    activeCycleId: "c-sample",
    cycles: {
        "c-sample": {
            id: "c-sample",
            start: "2026-11-17",
            created: "2026-11-17",
            notes: { clubs_6: "Cycle note." },
            draws: {
                "2026-11-17": {
                    card_code: "clubs_6",
                    capacity: "ordinary",
                    closed: true,
                    body: { physical: true, mental: true, items: { "Mental:0:Paced breathing": true } }
                },
                "2026-11-18": {
                    card_code: "hearts_ace",
                    capacity: "recovery",
                    closed: false,
                    body: { physical: false, mental: true }
                }
            }
        },
        "c-earlier": {
            id: "c-earlier",
            start: "2026-10-01",
            created: "2026-10-01",
            notes: {},
            draws: {
                "2026-10-02": { card_code: "spades_king", capacity: "expansive", closed: false }
            }
        }
    }
};

var exported = JSON.stringify(sample, null, 2);
var restored = sandbox.readPracticeBackup(exported);
assert("round-trip start", restored.cycles["c-sample"].start === "2026-11-17");
assert("round-trip second cycle", restored.cycles["c-earlier"].start === "2026-10-01");
assert("round-trip draw", restored.cycles["c-sample"].draws["2026-11-17"].card_code === "clubs_6");
assert("round-trip note", restored.notes.clubs_6 === "A private note.");
assert("round-trip cycle note", restored.cycles["c-sample"].notes.clubs_6 === "Cycle note.");
assert("round-trip capacity", restored.capacity === "constrained");
assert("round-trip draw capacity", restored.cycles["c-sample"].draws["2026-11-18"].capacity === "recovery");
assert("round-trip body", restored.cycles["c-sample"].draws["2026-11-17"].body.physical === true);
assert("round-trip body map", restored.body["2026-11-18:hearts_ace"].mental === false);
assert("round-trip items", restored.cycles["c-sample"].draws["2026-11-17"].body.items["Mental:0:Paced breathing"] === true);

var legacy = sandbox.readPracticeBackup(JSON.stringify({
    draws: {
        "2026-11-17": { card_code: "diamonds_2", capacity: "ordinary", closed: false }
    },
    notes: { diamonds_2: "From the previous site." },
    capacity: "ordinary"
}));
assert("legacy version", legacy.version === 2);
assert("legacy cycle", legacy.activeCycleId === "legacy-2026-11-17");
assert("legacy start", legacy.cycles["legacy-2026-11-17"].start === "2026-11-17");
assert("legacy draw", legacy.cycles["legacy-2026-11-17"].draws["2026-11-17"].card_code === "diamonds_2");
assert("legacy note", legacy.notes.diamonds_2 === "From the previous site.");

function rejects(name, text) {
    var threw = false;
    try { sandbox.readPracticeBackup(text); } catch (error) { threw = true; }
    assert(name, threw);
}

rejects("rejects plain text", "not json");
rejects("rejects unknown card", JSON.stringify({
    version: 2,
    notes: {},
    activeCycleId: "c1",
    cycles: { c1: { id: "c1", start: "2026-11-17", draws: { "2026-11-17": { card_code: "joker_red" } }, notes: {} } }
}));
rejects("rejects bad date", JSON.stringify({
    version: 2,
    notes: {},
    activeCycleId: "c1",
    cycles: { c1: { id: "c1", start: "2026-02-30", draws: {}, notes: {} } }
}));
rejects("rejects prototype key", '{"version":2,"notes":{},"activeCycleId":"c1","cycles":{"c1":{"id":"c1","start":"2026-11-17","draws":{},"notes":{}}},"__proto__":{"x":1}}');

if (failures.length) {
    console.error("Import checks failed:");
    failures.forEach(function (item) { console.error(" - " + item); });
    process.exit(1);
}
console.log("Export-import round trip passed, including a previous-domain backup.");
