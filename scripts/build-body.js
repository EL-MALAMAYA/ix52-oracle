"use strict";

var fs = require("fs");
var path = require("path");

function ex(name, instructions, fields) {
    var item = {
        name: name,
        instructions: instructions,
        restSeconds: fields.restSeconds || 0,
        minutes: fields.minutes,
        easierAlternative: fields.easier || ""
    };
    if (fields.sets) item.sets = fields.sets;
    if (fields.reps) item.reps = fields.reps;
    if (fields.durationSeconds) item.durationSeconds = fields.durationSeconds;
    return item;
}

function mind(name, instructions, minutes, category) {
    return { name: name, instructions: instructions, durationMinutes: minutes, category: category, minutes: minutes };
}

var library = {
    "march": ex("March in place", ["Stand tall, or sit and march the feet.", "Lift the knees only as high as is comfortable.", "Keep the movement light. Stop at the end of the minute."], { durationSeconds: 60, minutes: 1, easier: "Tap the feet on the floor while seated." }),
    "shoulder-rolls": ex("Shoulder rolls and arm circles", ["Roll the shoulders backward slowly.", "Make small arm circles.", "Keep the neck relaxed.", "Continue for the time shown."], { durationSeconds: 60, minutes: 1, easier: "Roll the shoulders only. Skip the arm circles." }),
    "neck-rom": ex("Neck range of motion", ["Sit tall.", "Look slowly left, center, and right.", "Tilt one ear toward the shoulder only a small distance, then the other.", "Do not force the range. Skip any direction that bothers you."], { durationSeconds: 90, minutes: 2, easier: "Turn only as far as the nose stays comfortable." }),
    "cat-cow": ex("Cat-cow", ["On hands and knees, or seated on a chair.", "Round the back as you breathe out.", "Gently lift the chest as you breathe in.", "Move slowly for the allotted time."], { durationSeconds: 90, minutes: 2, easier: "Stay seated and only round and lengthen the upper back." }),
    "ankle-circles": ex("Ankle circles", ["Sit with one foot lifted or resting on the opposite knee.", "Circle the ankle slowly one way, then the other.", "Repeat on the second foot."], { durationSeconds: 60, minutes: 1, easier: "Keep the foot on the floor and draw small circles with the toes." }),
    "wrist": ex("Wrist mobility", ["Extend one arm, palm up, and gently bend the wrist with the other hand.", "Turn the palm down and repeat.", "Switch arms. Stay in an easy range."], { durationSeconds: 60, minutes: 1, easier: "Open and close the hands without pulling on the wrist." }),
    "thoracic": ex("Seated spinal rotation", ["Sit sideways on a chair or face forward with feet planted.", "Rotate the chest to one side, using the chair for light support.", "Return to center and rotate the other way.", "Keep the movement slow."], { durationSeconds: 90, minutes: 2, easier: "Rotate only the head and upper chest a few inches." }),
    "hip-circles": ex("Hip circles", ["Stand with a hand on a chair, or sit tall.", "Circle the hips slowly in one direction, then the other.", "Keep the circle small."], { durationSeconds: 60, minutes: 1, easier: "Seated pelvic rocks forward and back." }),
    "ankle-rocks": ex("Ankle rocks", ["Stand facing a wall or sit with one foot forward.", "Bend the front knee so the ankle moves forward, heel down.", "Switch sides. Stay where the heel can rest down."], { durationSeconds: 60, minutes: 1, easier: "Seated, slide the foot forward and back a few inches." }),
    "chair-squat": ex("Chair squats", ["Stand in front of a stable chair.", "Lower yourself slowly until seated or lightly touching the chair.", "Stand back up in a controlled movement.", "Rest before the next set."], { sets: 2, reps: 10, restSeconds: 30, minutes: 3, easier: "Use the chair arms to help you stand." }),
    "wall-pushup": ex("Wall push-ups", ["Stand an arm's length from a wall.", "Place the palms on the wall at shoulder height.", "Bend the elbows and bring the chest toward the wall, then press back.", "Step closer to the wall to make it easier."], { sets: 2, reps: 8, restSeconds: 30, minutes: 3, easier: "Keep the feet closer to the wall and use a smaller bend." }),
    "calf-raise": ex("Standing calf raises", ["Stand behind a chair and hold it lightly.", "Rise onto the balls of the feet.", "Lower the heels slowly.", "Rest before the next set."], { sets: 2, reps: 12, restSeconds: 30, minutes: 2, easier: "Seated calf raises: lift the heels while the toes stay on the floor." }),
    "glute-bridge": ex("Glute bridges", ["Lie on your back with knees bent and feet flat, or skip this if lying down is uncomfortable.", "Press through the feet and lift the hips a comfortable height.", "Lower slowly.", "Rest before the next set."], { sets: 2, reps: 8, restSeconds: 30, minutes: 3, easier: "Lift the hips only a few inches, or do seated hip squeezes." }),
    "bird-dog": ex("Bird-dogs", ["Start on hands and knees, or seated.", "Reach one arm forward and the opposite leg back only as far as you can stay steady.", "Return and switch sides. Count one repetition per side.", "Rest before the next set."], { sets: 2, reps: 6, restSeconds: 30, minutes: 3, easier: "Slide the foot back while seated and reach the opposite arm a short distance." }),
    "dead-bug": ex("Dead bugs", ["Lie on your back with knees bent, or do the seated version.", "Lower one heel toward the floor while the low back stays comfortable.", "Return and switch sides.", "Rest before the next set."], { sets: 2, reps: 6, restSeconds: 30, minutes: 3, easier: "Seated, lift one knee, lower it, then the other knee." }),
    "hip-hinge": ex("Standing hip hinges", ["Stand with a soft bend in the knees, hands on a chair if you like.", "Send the hips back and tip the chest forward a short distance.", "Return to standing by pressing the feet down.", "Rest before the next set."], { sets: 2, reps: 8, restSeconds: 30, minutes: 3, easier: "Smaller range, hands staying on the chair the whole time." }),
    "reverse-lunge": ex("Supported reverse lunges", ["Hold a stable chair.", "Step one foot back and bend both knees a small amount.", "Return to standing. Alternate sides.", "Rest before the next set."], { sets: 2, reps: 6, restSeconds: 30, minutes: 3, easier: "Step back only a few inches, or march in place instead." }),
    "step-up": ex("Low step-ups", ["Use a stable low step or the bottom stair, with a hand on a rail.", "Step up with one foot, then the other, and step back down.", "Move slowly. Count one repetition per lead foot.", "Rest before the next set."], { sets: 2, reps: 6, restSeconds: 30, minutes: 3, easier: "Tap the step with the toes without standing all the way up." }),
    "balance": ex("Supported single-leg balance", ["Stand beside a chair and rest a hand on it.", "Lift one foot a few inches and hold.", "Switch sides.", "Look at a still point in front of you."], { sets: 2, durationSeconds: 20, restSeconds: 20, minutes: 2, easier: "Keep the toes of the lifted foot touching the floor." }),
    "heel-toe": ex("Heel-to-toe walking", ["Walk a short line, placing the heel just in front of the other toes.", "Use a wall or counter for light support.", "Turn slowly and walk back.", "Stop if balance feels uncertain."], { durationSeconds: 60, minutes: 2, easier: "Walk normally beside the wall with a slightly narrower stance." }),
    "knee-raises": ex("Alternating knee raises", ["Stand by a chair or sit tall.", "Lift one knee, lower it, then the other.", "Keep the pace comfortable."], { sets: 2, reps: 8, restSeconds: 30, minutes: 2, easier: "Seated marches." }),
    "lateral": ex("Lateral steps", ["Step to one side, then bring the other foot to meet it.", "Continue for a few steps, then return.", "Stay light on the feet."], { durationSeconds: 60, minutes: 2, easier: "Seated side leans, or small steps while holding a chair." }),
    "cross-reach": ex("Cross-body reaches", ["Stand or sit tall.", "Reach one hand across the body at chest height.", "Return and switch sides.", "Move only through a comfortable range."], { sets: 2, reps: 8, restSeconds: 20, minutes: 2, easier: "Smaller reaches while seated." }),
    "weight-shift": ex("Standing weight shifts", ["Stand with feet hip-width apart, a chair within reach.", "Shift the weight slowly onto one foot, then the other.", "Keep both feet on the floor."], { durationSeconds: 60, minutes: 2, easier: "Seated, shift the weight from one sitting bone to the other." }),
    "calf-stretch": ex("Calf stretch", ["Face a wall and place one foot back.", "Keep the back heel down and bend the front knee slightly.", "Hold an easy stretch, then switch sides."], { durationSeconds: 60, minutes: 1, easier: "Seated, loop a towel around the foot and draw the toes toward you gently." }),
    "hamstring": ex("Seated hamstring stretch", ["Sit on a chair with one leg forward, heel on the floor.", "Hinge from the hips only as far as the back of the leg feels a mild stretch.", "Switch sides."], { durationSeconds: 60, minutes: 1, easier: "A smaller hinge, or skip the stretch and rest the leg." }),
    "hip-flexor": ex("Hip flexor stretch", ["Kneel on a cushion or stand in a short stride, holding a chair.", "Gently shift the weight forward until the front of the back hip feels a mild stretch.", "Switch sides."], { durationSeconds: 60, minutes: 1, easier: "Stay standing in a short stride without kneeling." }),
    "chest-door": ex("Chest doorway stretch", ["Stand in a doorway or beside a wall.", "Place one forearm on the frame and turn the body slightly away.", "Hold a mild stretch across the chest, then switch sides."], { durationSeconds: 60, minutes: 1, easier: "Clasp the hands behind the back, or simply open the arms a few inches while seated." }),
    "quad": ex("Supported quadriceps stretch", ["Hold a chair.", "Bend one knee and hold the ankle or pant leg behind you.", "Keep the knees close. Switch sides.", "Skip this if the knee objects."], { durationSeconds: 45, minutes: 1, easier: "Stand in a short stride and tuck the hips slightly. Do not pull the foot." }),
    "figure-four": ex("Seated figure-four stretch", ["Sit tall and place one ankle across the opposite knee.", "Hinge forward slightly if you want a mild stretch.", "Switch sides. Skip if the hip or knee objects."], { durationSeconds: 60, minutes: 1, easier: "Keep the ankle lower, across the shin, and do not hinge." }),
    "cross-shoulder": ex("Shoulder cross-body stretch", ["Bring one arm across the chest.", "Use the other hand to hold it gently in place.", "Switch sides."], { durationSeconds: 45, minutes: 1, easier: "Lay the arm across the body without pulling it." }),
    "child": ex("Supported rest pose", ["Sit back toward the heels on a cushion, or fold forward from a chair onto your thighs.", "Rest the arms.", "Breathe ordinarily. Come up if the position is not comfortable."], { durationSeconds: 60, minutes: 1, easier: "Rest the forearms on a table and let the head hang slightly." }),
    "side-plank": ex("Knee side support", ["Lie on one side, or sit and lean onto one forearm.", "Lift the hips only a little, or simply hold a side-lean.", "Switch sides.", "Stop if the shoulder complains."], { sets: 2, durationSeconds: 15, restSeconds: 20, minutes: 2, easier: "Stay seated and lean gently to each side." }),
    "modified-plank": ex("Incline plank", ["Place both hands on a counter or sturdy table.", "Step the feet back until the body is a straight line you can hold easily.", "Hold, then step forward.", "Bend the knees or move the feet closer to make it easier."], { sets: 2, durationSeconds: 15, restSeconds: 30, minutes: 2, easier: "A wall lean: hands on the wall, body slightly angled." }),
    "walk": ex("Easy walk", ["Walk indoors or just outside at a pace you could keep while talking.", "Turn around whenever you like.", "Stop while the effort is still light."], { durationSeconds: 180, minutes: 3, easier: "Walk a shorter path, or march beside a chair." }),
    "seated-shoulder": ex("Seated shoulder mobility", ["Sit comfortably.", "Roll the shoulders, then lift them and let them drop.", "Open the arms to the sides only as far as is easy."], { durationSeconds: 120, minutes: 2, easier: "Shoulder rolls only." })
};

var mental = {
    "paced": mind("Paced breathing", ["Sit comfortably.", "Inhale gently for about 4 seconds.", "Exhale gently for about 6 seconds.", "Do not hold the breath.", "If the count is too long, use a shorter pair that still lets the exhale be a little longer."], 4, "breathing"),
    "paced-short": mind("Paced breathing", ["Sit or lie down.", "Inhale gently, then exhale a little longer.", "Continue for the time shown, at a pace that stays easy."], 3, "breathing"),
    "diaphragm": mind("Diaphragmatic breathing", ["Sit or lie in a comfortable position.", "Rest a hand on the belly if you want.", "Breathe gently and let the abdomen move without forcing a deep breath.", "Continue at an easy pace."], 4, "breathing"),
    "long-exhale": mind("Extended-exhalation breathing", ["Breathe in at a comfortable size.", "Let the exhale last slightly longer than the inhale.", "If you feel strained, return to ordinary breathing."], 4, "breathing"),
    "slow-breath": mind("Slow breathing", ["Sit or lie down.", "Breathe at a quiet, unforced pace.", "There is no count you must hit.", "Stop whenever you want."], 3, "breathing"),
    "pmr": mind("Progressive muscle relaxation", ["Move through the hands and arms, then the shoulders, then the legs and feet.", "Gently tense each area for about 3 to 5 seconds.", "Release for about 10 seconds and notice the change.", "Skip any area that is painful. Do not use a strong contraction."], 5, "relaxation"),
    "pmr-short": mind("Short muscle release", ["Hands, then shoulders, then feet.", "Gently tense for about 3 seconds and release.", "Skip anything painful."], 3, "relaxation"),
    "quiet": mind("Quiet seated rest", ["Sit or lie somewhere supported.", "Let the eyes close or rest on one still point.", "When a thought arrives, return to the feeling of the chair or the bed.", "No task follows this."], 3, "relaxation"),
    "focus": mind("Single-task focus", ["Choose one small task.", "Work on only that task.", "When you notice a distraction, return to the task.", "Stop when the time ends, even if the task is unfinished."], 4, "attention"),
    "focus-long": mind("Single-task focus", ["Choose one small task.", "Work on only that task for 6 minutes.", "Return when distracted.", "Stop when the time ends."], 6, "attention"),
    "recall": mind("Read and recall", ["Read a short passage, a note, or a page you already meant to read.", "Close it.", "Name up to three main ideas in your own words.", "Stop after the recall. Do not start a second passage."], 5, "attention"),
    "reset": mind("Attention reset", ["Write the current priority in one line.", "List up to three immediate steps.", "Choose the first step.", "Set it aside or begin it for the remaining minute. Then stop."], 4, "organization"),
    "columns": mind("Three-column notes", ["Make three short headings: What happened, What I am assuming, What I can reasonably do next.", "Write one or two lines under each.", "Stop at the end of the time. Do not solve the whole issue."], 5, "organization"),
    "declutter": mind("Mental declutter", ["Set the time and write unfinished tasks or concerns as they come.", "Select one item to address later or in the next small step.", "Leave the rest on the page for a later review.", "Close the note."], 4, "organization"),
    "priority": mind("Three-step plan", ["Write the one thing that would make the next hour kinder or clearer.", "List up to three steps.", "Circle the first step only.", "Do not start a second plan."], 5, "organization"),
    "reflect": mind("Brief reflection", ["Write one concrete event from the day.", "Write one useful observation about it.", "Write one next action or one adjustment.", "Stop after those three lines."], 4, "organization")
};

function clone(item, changes) {
    var next = JSON.parse(JSON.stringify(item));
    Object.keys(changes || {}).forEach(function (key) { next[key] = changes[key]; });
    return next;
}

function sum(list) {
    return list.reduce(function (total, item) { return total + item.minutes; }, 0);
}

function variant(parts, optional) {
    var total = sum(parts.warmup) + sum(parts.physical) + sum(parts.mental) + sum(parts.cooldown);
    return {
        warmup: parts.warmup,
        physical: parts.physical,
        mental: parts.mental,
        cooldown: parts.cooldown,
        total_minutes: total,
        optional: Boolean(optional)
    };
}

function byId(id) {
    var item = library[id] || mental[id];
    if (!item) throw new Error("Missing " + id);
    return JSON.parse(JSON.stringify(item));
}

function scaleMain(id, mode) {
    var item = byId(id);
    if (mode === "ordinary") return item;
    if (mode === "expansive") {
        if (item.sets) {
            item.sets += 1;
            item.minutes += 1;
        } else {
            item.minutes += 1;
            if (item.durationSeconds) item.durationSeconds += 30;
        }
        return item;
    }
    if (item.sets) {
        item.sets = 1;
        if (item.reps) item.reps = Math.max(4, Math.round(item.reps * 0.7));
        item.minutes = Math.max(1, Math.round(item.minutes * 0.6));
    } else {
        item.minutes = Math.max(1, Math.round(item.minutes * 0.6));
        if (item.durationSeconds) item.durationSeconds = Math.max(30, Math.round(item.durationSeconds * 0.6));
    }
    return item;
}

var cards = [
    ["hearts_ace", "Receive", "Chest opening and an easy belly breath", "Open the Chest", "Diaphragmatic Breathing", ["shoulder-rolls"], ["chest-door", "cat-cow"], ["child"], "diaphragm", "seated-shoulder"],
    ["hearts_2", "Accompany", "A shared pace and a longer exhale", "Keep an Easy Pace", "Extended Exhale", ["march"], ["lateral", "hip-circles"], ["cross-shoulder"], "long-exhale", "ankle-circles"],
    ["hearts_3", "Validate", "Shoulder ease and muscle release", "Soften the Shoulders", "Muscle Release", ["shoulder-rolls"], ["cross-shoulder", "neck-rom"], ["child"], "pmr", "seated-shoulder"],
    ["hearts_4", "Shelter", "A quieter seat and slow breathing", "Find a Supported Seat", "Quiet Breathing", ["neck-rom"], ["thoracic", "child"], ["cross-shoulder"], "slow-breath", "child"],
    ["hearts_5", "Disarm", "Chest stretch and a short release", "Set the Shoulders Down", "Shoulder Release", ["shoulder-rolls"], ["chest-door", "wrist"], ["cross-shoulder"], "pmr-short", "seated-shoulder"],
    ["hearts_6", "Reassure", "Calf ease and a steady breath", "Steady the Legs", "Steady Breath", ["ankle-circles"], ["calf-stretch", "walk"], ["child"], "diaphragm", "calf-stretch"],
    ["hearts_7", "Belong", "Hip ease and paced breathing", "Settle the Hips", "Paced Breathing", ["hip-circles"], ["figure-four", "ankle-circles"], ["hamstring"], "paced", "figure-four"],
    ["hearts_8", "Celebrate", "Light rhythm and a three-line note", "Light Rhythm", "Three-Line Note", ["march"], ["knee-raises", "lateral"], ["cross-shoulder"], "reflect", "seated-shoulder"],
    ["hearts_9", "Confide", "Hip flexor ease and a short written sort", "Ease the Front of the Hip", "Sort One Concern", ["hip-circles"], ["hip-flexor", "hamstring"], ["child"], "columns", "hip-flexor"],
    ["hearts_10", "Forgive", "A rest pose and a longer exhale", "Rest the Back", "Longer Exhale", ["cat-cow"], ["child", "cross-shoulder"], ["neck-rom"], "long-exhale", "child"],
    ["hearts_jack", "Welcome", "Side steps and a short list", "Open the Room", "Park the Extra List", ["ankle-circles"], ["lateral", "ankle-rocks"], ["calf-stretch"], "declutter", "ankle-circles"],
    ["hearts_queen", "Nurture", "Supported stretches and muscle relaxation", "Care for the Legs and Chest", "Progressive Muscle Relaxation", ["ankle-circles"], ["quad", "calf-stretch"], ["child"], "pmr", "seated-shoulder"],
    ["hearts_king", "Cherish", "A supported fold and a hamstring stretch, then quiet rest", "Rest Forward", "Quiet Rest", ["neck-rom"], ["child", "hamstring"], ["wrist"], "quiet", "child"],
    ["diamonds_ace", "Inventory", "A first squat and push pattern, then a written stocktake", "Learn Two Basics", "Three-Column Stocktake", ["shoulder-rolls"], ["chair-squat", "wall-pushup"], ["hip-hinge"], "columns", "seated-shoulder"],
    ["diamonds_2", "Balance", "Supported balance and slow breathing", "Balance with Support", "Paced Breathing", ["weight-shift"], ["balance", "heel-toe"], ["ankle-circles"], "paced", "weight-shift"],
    ["diamonds_3", "Assemble", "Bridge and bird-dog, then a three-step list", "Put Two Patterns Together", "Attention Reset", ["cat-cow"], ["glute-bridge", "bird-dog"], ["child"], "reset", "cat-cow"],
    ["diamonds_4", "Maintain", "Calves and a hip hinge, then one list to park", "Keep the Basics", "Park the Extra Tasks", ["ankle-circles"], ["calf-raise", "hip-hinge"], ["calf-stretch"], "declutter", "calf-stretch"],
    ["diamonds_5", "Simplify", "Spine mobility and a short priority list", "Simplify the Spine", "Choose One Task", ["ankle-circles"], ["cat-cow", "thoracic"], ["hamstring"], "priority", "thoracic"],
    ["diamonds_6", "Exchange", "Step-ups and side steps, then one timed task", "Step and Return", "One Task Only", ["march"], ["step-up", "lateral"], ["calf-stretch"], "focus", "march"],
    ["diamonds_7", "Prune", "A smaller core pattern and a shorter list", "Trim the Effort", "Cross Off the Rest", ["dead-bug"], ["wall-pushup", "dead-bug"], ["child"], "declutter", "dead-bug"],
    ["diamonds_8", "Practice", "Repeatable squats and calf raises, then focused attention", "Repeat Two Lifts", "Five-Minute Focus", ["march"], ["chair-squat", "calf-raise"], ["calf-stretch"], "focus", "chair-squat"],
    ["diamonds_9", "Provision", "A short walk and a bridge, then the next three steps", "Prepare the Next Hour", "Three-Step Plan", ["march"], ["walk", "glute-bridge"], ["hip-flexor"], "priority", "walk"],
    ["diamonds_10", "Document", "A hip hinge and bird-dog, then three written lines", "Note the Position", "Three Lines", ["shoulder-rolls"], ["hip-hinge", "bird-dog"], ["hamstring"], "reflect", "hip-hinge"],
    ["diamonds_jack", "Measure", "A measured walk and a balance hold", "Count Only the Form", "Set the Next Step", ["weight-shift"], ["heel-toe", "balance"], ["ankle-circles"], "reset", "balance"],
    ["diamonds_queen", "Cultivate", "Squats and a hip-flexor stretch, then a written check", "Tend the Basics", "What Needs One Condition", ["hip-circles"], ["chair-squat", "hip-flexor"], ["hamstring"], "columns", "hip-flexor"],
    ["diamonds_king", "Steward", "Bridges and calf raises, then one kept task", "Keep What Works", "Keep One Item", ["ankle-rocks"], ["glute-bridge", "calf-raise"], ["calf-stretch"], "declutter", "calf-raise"],
    ["clubs_ace", "Prototype", "A first circuit of squat, wall push-up, and marching", "Try a Small Circuit", "Name the First Test", ["march"], ["chair-squat", "wall-pushup", "knee-raises"], ["cross-shoulder"], "reset", "march"],
    ["clubs_2", "Select", "Bird-dog and dead bug, then one chosen task", "Choose One Pattern", "Work on One Thing", ["cat-cow"], ["bird-dog", "dead-bug"], ["child"], "focus", "bird-dog"],
    ["clubs_3", "Collaborate", "Side steps and cross-body reaches, then a timed focus", "Share a Rhythm", "Stay with One Task", ["march"], ["lateral", "cross-reach"], ["cross-shoulder"], "focus", "cross-reach"],
    ["clubs_4", "Frame", "Timed marching and wall push-ups inside a short window", "Move Inside a Timer", "Stop When the Timer Ends", ["march"], ["wall-pushup", "knee-raises"], ["chest-door"], "focus", "march"],
    ["clubs_5", "Play", "Light side steps and knee raises with no score", "Move without a Score", "Read and Recall", ["shoulder-rolls"], ["lateral", "knee-raises"], ["cross-shoulder"], "recall", "lateral"],
    ["clubs_6", "Amplify", "A full-body set and a focus block that stays moderate", "Full-Body Activation", "Breathing and Focus", ["march", "shoulder-rolls"], ["chair-squat", "wall-pushup", "calf-raise"], ["calf-stretch", "cross-shoulder"], "paced", "seated-shoulder"],
    ["clubs_7", "Persist", "Squats, bridges, and calf raises, returned to at an easy pace", "Return to the Set", "Return to the Task", ["march"], ["chair-squat", "glute-bridge", "calf-raise"], ["calf-stretch"], "focus", "chair-squat"],
    ["clubs_8", "Iterate", "Bird-dog, dead bug, and a wall push-up with one change of pace", "Change One Detail", "Stay with the Revision", ["cat-cow"], ["bird-dog", "dead-bug", "wall-pushup"], ["child"], "focus", "cat-cow"],
    ["clubs_9", "Edit", "A shorter support hold and a shorter list", "Keep the Short Version", "Keep One Line", ["shoulder-rolls"], ["modified-plank", "side-plank"], ["chest-door"], "declutter", "modified-plank"],
    ["clubs_10", "Integrate", "Squat, bird-dog, and bridge joined into one short session", "Join Three Patterns", "Join the Next Steps", ["hip-circles"], ["chair-squat", "bird-dog", "glute-bridge"], ["hamstring"], "priority", "chair-squat"],
    ["clubs_jack", "Announce", "Hip hinge and calf raises, then a plain three-step note", "Stand and Speak from a Stable Base", "Write the Next Step Plainly", ["shoulder-rolls"], ["hip-hinge", "calf-raise"], ["chest-door"], "reset", "hip-hinge"],
    ["clubs_queen", "Mentor", "Slow bird-dogs and bridges, then a read-and-recall", "Teach the Pace", "Read and Recall", ["cat-cow"], ["bird-dog", "glute-bridge"], ["child"], "recall", "bird-dog"],
    ["clubs_king", "Release", "Easy marching and a shoulder stretch, then a long exhale", "Put the Arms Down", "Extended Exhale", ["march"], ["cross-shoulder", "lateral"], ["child"], "long-exhale", "cross-shoulder"],
    ["spades_ace", "Observe", "Neck and shoulder mobility, then paced breathing", "Look without Forcing Range", "Paced Breathing", ["neck-rom"], ["shoulder-rolls", "thoracic"], ["cross-shoulder"], "paced", "neck-rom"],
    ["spades_2", "Distinguish", "A rotation and a weight shift, then a three-column note", "Two Positions", "Separate Fact from Assumption", ["weight-shift"], ["thoracic", "balance"], ["neck-rom"], "columns", "thoracic"],
    ["spades_3", "Question", "A short walk and ankle rocks, then one written priority", "Walk the Question", "One Next Step", ["ankle-rocks"], ["walk", "ankle-circles"], ["calf-stretch"], "reset", "walk"],
    ["spades_4", "Filter", "Wrist and upper-back mobility, then a parked list", "Reduce the Input", "Leave the Rest on the Page", ["neck-rom"], ["wrist", "thoracic"], ["cross-shoulder"], "declutter", "neck-rom"],
    ["spades_5", "Reconsider", "A supported reverse step and a short balance walk", "Step Back and Return", "Rewrite the Next Step", ["weight-shift"], ["reverse-lunge", "heel-toe"], ["hip-flexor"], "columns", "reverse-lunge"],
    ["spades_6", "Decant", "A rest pose and a longer exhale", "Let the Breath Settle", "Extended Exhale", ["cat-cow"], ["child", "neck-rom"], ["cross-shoulder"], "long-exhale", "child"],
    ["spades_7", "Prioritize", "A short walk and a calf stretch, then a three-step plan", "Walk, Then Choose", "Three-Step Plan", ["march"], ["walk", "calf-stretch"], ["hamstring"], "priority", "walk"],
    ["spades_8", "Constrain", "Movement kept close to the chair, then one parked item", "Stay in a Small Area", "Choose One Limit", ["wrist"], ["thoracic", "march"], ["cross-shoulder"], "declutter", "thoracic"],
    ["spades_9", "Name", "Neck and shoulder stretches, then three plain lines", "Name the Range", "Write It Plainly", ["neck-rom"], ["cross-shoulder", "wrist"], ["child"], "reflect", "neck-rom"],
    ["spades_10", "Conclude", "A shoulder stretch and a hamstring stretch, then a closing breath", "Close the Session", "Closing Breath", ["shoulder-rolls"], ["cross-shoulder", "hamstring"], ["child"], "long-exhale", "cross-shoulder"],
    ["spades_jack", "Investigate", "Ankle rocks and neck motion, then a short read", "Check One Joint", "Read and Recall", ["ankle-rocks"], ["ankle-circles", "neck-rom"], ["calf-stretch"], "recall", "ankle-circles"],
    ["spades_queen", "Clarify", "Upper-back rotation and a chest stretch, then three columns", "Clear the Upper Back", "Three Clear Lines", ["thoracic"], ["chest-door", "neck-rom"], ["cross-shoulder"], "columns", "thoracic"],
    ["spades_king", "Decide", "A balance hold and a hip hinge, then one chosen step", "Choose a Side and Stay", "Name the First Step", ["weight-shift"], ["balance", "hip-hinge", "lateral"], ["calf-stretch"], "reset", "balance"]
];

function budget(variant, target) {
    var items = [];
    ["warmup", "physical", "mental", "cooldown"].forEach(function (key) {
        variant[key].forEach(function (item) {
            items.push({ key: key, item: item, weight: key === "physical" || key === "mental" ? 3 : 1 });
        });
    });
    if (!items.length) return variant;
    items.forEach(function (entry) { entry.item.minutes = 1; });
    var remaining = target - items.length;
    var weight = items.reduce(function (sum, entry) { return sum + entry.weight; }, 0);
    items.forEach(function (entry) {
        var share = remaining > 0 ? Math.floor(remaining * entry.weight / weight) : 0;
        entry.item.minutes += share;
        entry.share = share;
    });
    var used = items.reduce(function (sum, entry) { return sum + entry.item.minutes; }, 0);
    var leftover = target - used;
    var index = 0;
    while (leftover > 0) {
        items[index % items.length].item.minutes += 1;
        leftover -= 1;
        index += 1;
    }
    variant.mental.forEach(function (item) { item.durationMinutes = item.minutes; });
    ["warmup", "physical", "cooldown"].forEach(function (key) {
        variant[key].forEach(function (item) {
            if (!item.sets) item.durationSeconds = item.minutes * 60;
        });
    });
    variant.total_minutes = target;
    return variant;
}

function build(mode, card) {
    if (card[0] === "clubs_6") return clubsSix(mode);
    if (mode === "recovery") {
        return budget(variant({
            warmup: [],
            physical: [byId(card[9])],
            mental: [byId("slow-breath")],
            cooldown: []
        }, true), 5);
    }
    if (mode === "constrained") {
        var move = scaleMain(card[6][0], "constrained");
        var breath = clone(byId("paced-short"), {});
        var transition = ex("Transition", ["Sit down.", "Shake the hands lightly or let them rest.", "Take one ordinary breath before the next part."], { durationSeconds: 60, minutes: 1, easier: "Remain seated." });
        return budget(variant({ warmup: [], physical: [move], mental: [breath], cooldown: [transition] }, false), 9);
    }
    var warmup = card[5].map(function (id) {
        var item = byId(id);
        if (mode === "expansive") item.minutes += 1;
        return item;
    });
    var physical = card[6].map(function (id) { return scaleMain(id, mode); });
    var cooldown = card[7].map(function (id) {
        var item = byId(id);
        if (mode === "expansive") item.minutes += 1;
        return item;
    });
    var mentalId = card[8];
    var mentalItem = byId(mentalId);
    if (mode === "expansive") {
        mentalItem.durationMinutes = Math.min(6, mentalItem.durationMinutes + 2);
        mentalItem.minutes = mentalItem.durationMinutes;
    }
    var built = variant({ warmup: warmup, physical: physical, mental: [mentalItem], cooldown: cooldown }, false);
    var targets = { expansive: 26, ordinary: 18, constrained: 9, recovery: 5 };
    return budget(built, targets[mode]);
}

function clubsSix(mode) {
    if (mode === "ordinary") {
        return variant({
            warmup: [
                ex("March in place", ["March for 60 seconds at a talking pace.", "If standing is tiring, march the feet while seated."], { durationSeconds: 60, minutes: 1, easier: "Seated foot taps for 60 seconds." }),
                ex("Shoulder rolls and arm circles", ["30 seconds of slow shoulder rolls.", "30 seconds of small arm circles."], { durationSeconds: 60, minutes: 1, easier: "Shoulder rolls only." })
            ],
            physical: [
                ex("Chair squats", ["Stand in front of a stable chair.", "Lower yourself slowly until seated or lightly touching the chair.", "Stand back up in a controlled movement.", "Repeat 10 times.", "Rest 30 seconds before the second set."], { sets: 2, reps: 10, restSeconds: 30, minutes: 2, easier: "Use the chair arms for support." }),
                ex("Wall push-ups", ["Stand an arm's length from a wall, palms at shoulder height.", "Bend the elbows and bring the chest toward the wall.", "Press back to the start.", "Repeat 8 times.", "Rest 30 seconds before the second set."], { sets: 2, reps: 8, restSeconds: 30, minutes: 2, easier: "Step the feet closer to the wall." }),
                ex("Standing calf raises", ["Hold a chair lightly.", "Rise onto the balls of the feet and lower slowly.", "Repeat 12 times.", "Rest 30 seconds before the second set."], { sets: 2, reps: 12, restSeconds: 30, minutes: 2, easier: "Seated heel lifts." })
            ],
            mental: [
                mind("Paced breathing", ["Sit comfortably.", "Inhale gently for about 4 seconds.", "Exhale gently for about 6 seconds.", "Continue for 4 minutes without holding the breath.", "Shorten the count if it feels forced."], 4, "breathing"),
                mind("Focus practice", ["Choose one small task.", "Work on that task without switching activities.", "When distracted, return to the task.", "Stop when 4 minutes end."], 4, "attention")
            ],
            cooldown: [
                ex("Calf and shoulder stretch", ["Hold an easy calf stretch for about 30 seconds per side.", "Then hold an easy cross-body shoulder stretch for about 20 seconds per side."], { durationSeconds: 90, minutes: 2, easier: "Seated calf stretch with a towel, and a smaller shoulder stretch." })
            ]
        }, false);
    }
    if (mode === "expansive") {
        return variant({
            warmup: [
                ex("March in place", ["March for 90 seconds at a talking pace.", "Keep the effort light enough that you could talk."], { durationSeconds: 90, minutes: 2, easier: "Seated marching." }),
                ex("Shoulder rolls and arm circles", ["Shoulder rolls for 30 seconds.", "Arm circles for 30 seconds."], { durationSeconds: 60, minutes: 1, easier: "Shoulder rolls only." })
            ],
            physical: [
                ex("Chair squats", ["Same chair squat as the ordinary set.", "Perform 3 sets of 10.", "Rest 30 seconds between sets.", "Stop early if the legs feel heavy."], { sets: 3, reps: 10, restSeconds: 30, minutes: 4, easier: "2 sets of 8 with the hands on the chair." }),
                ex("Wall push-ups", ["3 sets of 8 wall push-ups.", "Rest 30 seconds between sets."], { sets: 3, reps: 8, restSeconds: 30, minutes: 4, easier: "2 sets of 6, feet closer to the wall." }),
                ex("Standing calf raises", ["2 sets of 12.", "Rest 30 seconds between sets."], { sets: 2, reps: 12, restSeconds: 30, minutes: 2, easier: "Seated heel lifts, 2 sets of 10." })
            ],
            mental: [
                mind("Paced breathing", ["Inhale about 4 seconds, exhale about 6.", "Continue for 5 minutes. Shorten the count if needed."], 5, "breathing"),
                mind("Focus practice", ["Choose one small task and stay with it for 6 minutes.", "Return when distracted. Stop when the time ends."], 6, "attention")
            ],
            cooldown: [
                ex("Calf and shoulder stretch", ["Calf stretch, about 30 seconds per side.", "Shoulder stretch, about 20 seconds per side.", "Then sit for the remaining time."], { durationSeconds: 120, minutes: 3, easier: "Seated versions of both stretches." })
            ]
        }, false);
    }
    if (mode === "constrained") {
        return variant({
            warmup: [ex("Gentle marching", ["March or tap the feet for 2 minutes.", "Stop if you want a pause, then continue at the same easy pace."], { durationSeconds: 120, minutes: 2, easier: "Seated foot taps." })],
            physical: [
                ex("Chair squats", ["1 set of 8 chair squats.", "Rest as needed. Use the chair arms if you want."], { sets: 1, reps: 8, restSeconds: 20, minutes: 2, easier: "1 set of 5 with arm support." }),
                ex("Wall push-ups", ["Stand an arm's length from the wall.", "1 set of 6 wall push-ups. Step closer if you want them easier."], { sets: 1, reps: 6, restSeconds: 20, minutes: 1, easier: "1 set of 4, feet closer to the wall." })
            ],
            mental: [mind("Paced breathing", ["Inhale gently and exhale a little longer.", "Continue for 3 minutes."], 3, "breathing")],
            cooldown: [ex("Transition", ["Sit down.", "Let the hands rest.", "Take one ordinary breath."], { durationSeconds: 60, minutes: 1, easier: "Already seated is fine." })]
        }, false);
    }
    return variant({
        warmup: [],
        physical: [ex("Seated shoulder mobility", ["For 2 minutes, roll the shoulders and lift the arms only as far as is comfortable.", "Skip the arm lifts if the shoulders are sore."], { durationSeconds: 120, minutes: 2, easier: "Shoulder rolls only, or skip movement." })],
        mental: [mind("Comfortable slow breathing", ["Breathe at an easy pace for 3 minutes.", "No count is required.", "You may stop at any time."], 3, "breathing")],
        cooldown: []
    }, true);
}

var records = cards.map(function (card) {
    var variants = {
        expansive: build("expansive", card),
        ordinary: build("ordinary", card),
        constrained: build("constrained", card),
        recovery: build("recovery", card)
    };
    return {
        card_code: card[0],
        verb: card[1],
        theme: card[2],
        physical_title: card[3],
        mental_title: card[4],
        capacity_variants: variants
    };
});

var seen = {};
records.forEach(function (record) {
    var key = record.capacity_variants.ordinary.physical.map(function (item) { return item.name; }).join("|") + "::" + record.capacity_variants.ordinary.mental.map(function (item) { return item.name; }).join("|");
    if (seen[key]) throw new Error("Duplicate ordinary pair " + record.card_code + " and " + seen[key]);
    seen[key] = record.card_code;
});

fs.writeFileSync(path.join(__dirname, "..", "data", "editions", "2026", "body.js"), "/* Concrete Body & Mind routines for the 52 standard cards. */\nvar BODY_2026 = " + JSON.stringify(records, null, 4) + ";\n");
records.forEach(function (record) {
    ["expansive", "ordinary", "constrained", "recovery"].forEach(function (mode) {
        var variant = record.capacity_variants[mode];
        var total = ["warmup", "physical", "mental", "cooldown"].reduce(function (sum, key) {
            return sum + variant[key].reduce(function (inner, item) { return inner + item.minutes; }, 0);
        }, 0);
        if (total !== variant.total_minutes) throw new Error(record.card_code + " " + mode + " total mismatch");
        if (variant.total_minutes > 30) throw new Error(record.card_code + " " + mode + " over 30");
    });
});
console.log("Wrote " + records.length + " exercise routines");
console.log("Ordinary minutes", records.map(function (record) { return record.capacity_variants.ordinary.total_minutes; }).join(","));
