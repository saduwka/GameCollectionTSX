import type { CollectionText } from "./collections.types";

const source =
  "Names, covers, and community scores come from IGDB. Session length is a Gamevening editorial estimate, not the IGDB time-to-beat field.";
const checked = "Checked on 21 October 2026.";
const pc = "PC.";
const pcLocal = "PC, locally for two people on one computer.";

export const collectionsEn: Record<string, CollectionText> = {
  "coop-pc": {
    title: "What to play together on PC",
    description:
      "Three games where a second person is required: It Takes Two, Overcooked 2, and Stardew Valley.",
    intro:
      "This list is for an evening with a second person and one computer. Plenty of games mention co-op, but you can finish most of them alone. These need the other person. One PC is enough, and you can stop without losing the evening.",
    source,
    checked,
    games: {
      10135243: {
        fit: "A pair who want a shared story on one computer.",
        session: "One chapter. A chapter break is a clean place to stop.",
        evening: "The whole game does not fit one evening. One chapter does.",
        platforms: pcLocal,
        why: "It does not start for one player. Each chapter changes how you play together, and a chapter break is a clean place to stop.",
        notFor: "Anyone playing alone.",
      },
      10103341: {
        fit: "A pair who want a short scramble, not a story.",
        session: "About half an hour, one level.",
        evening: "One level fits an evening. The whole game does not.",
        platforms: pcLocal,
        why: "Half an hour in a kitchen. You either agree on the fly or the order burns. Short, and immediately for two.",
        notFor: "Anyone who wants a quiet evening without a rush.",
      },
      10017000: {
        fit: "A pair who want a quiet shared day.",
        session: "One in-game day is short. You can leave any evening.",
        evening: "The whole farm does not close in one evening. One day does, and the progress stays.",
        platforms: "PC, one farm for two, locally on one computer.",
        why: "One farm for two. A day is short, you can leave any evening, and the progress stays.",
        notFor: "Anyone who wants to finish the game today, or who is playing alone.",
      },
    },
  },
  "short-evening": {
    title: "Short games for an evening",
    description:
      "Games that honestly fit one evening: A Short Hike, Into the Breach, Unpacking, Dorfromantik, and Overcooked 2.",
    intro:
      "A short game is one you can finish before sleep, not one whose store page says ten hours. These either end, or a single match ends. No open world where one more quest eats the night.",
    source,
    checked,
    games: {
      10116753: {
        fit: "Anyone who wants to finish a game before sleep, with no grind.",
        session: "The whole walk to the summit.",
        evening: "Yes, the whole game. This is a full playthrough, not a slice of a long game.",
        platforms: pc,
        why: "The whole game fits one evening. You walk to the summit and talk to birds, with no grind.",
        notFor: "Anyone looking for a long open world.",
      },
      10027117: {
        fit: "Anyone who wants one clear match.",
        session: "About half an hour.",
        evening: "One match, yes. The whole campaign is not promised for one evening.",
        platforms: pc,
        why: "One match is about half an hour. Losing does not sting, and the thinking feels good.",
        notFor: "Anyone who wants the story from the start to the credits tonight.",
      },
      10115843: {
        fit: "Anyone who wants to sort things with no timer.",
        session: "One room.",
        evening: "A room can close in one evening. You can stop at a room boundary.",
        platforms: pc,
        why: "You unpack boxes and piece together a life. There is no timer, and a room is a clean ending.",
        notFor: "Anyone who wants combat, a score, or an open world.",
      },
      10134799: {
        fit: "Anyone who wants to place tiles until the mood runs out.",
        session: "Until the stack or the mood runs out. The session limits itself.",
        evening: "There is a complete piece for one evening. A full playthrough is not required: there are no enemies.",
        platforms: pc,
        why: "You place tiles until the stack or the mood runs out. No enemies, and the session limits itself.",
        notFor: "Anyone who wants a story with an ending, or an opponent.",
      },
      10103341: {
        fit: "Anyone who wants one short shift tonight.",
        session: "One level. A level ends on its own.",
        evening: "One restaurant, yes. The whole game, no.",
        platforms: pc,
        why: "A level ends on its own. If the evening is already late, one restaurant is enough.",
        notFor: "Anyone who wants to finish the whole game tonight.",
      },
    },
  },
  relax: {
    title: "Calm games after work",
    description: "No timer and no guilt: Unpacking, Dorfromantik, Stardew Valley, and A Short Hike.",
    intro:
      "After work you do not always need another system to beat. These have no enemy you feel guilty for ignoring and no timer shouting that you are slow. You can pause any minute.",
    source,
    checked,
    games: {
      10115843: {
        fit: "After work, when you want your hands busy and nothing to beat.",
        session: "One room. There is no timer.",
        evening: "A room can finish. There is no defeat, and you can stop any minute.",
        platforms: pc,
        why: "Your hands sort boxes and your head rests. No score and no defeat.",
        notFor: "Anyone who wants pressure, a score, or a boss.",
      },
      10134799: {
        fit: "After work, when a mistake should not spoil the evening.",
        session: "While you place tiles. There is no timer.",
        evening: "You cannot lose the evening. You can stop any minute, and there is no boss.",
        platforms: pc,
        why: "A village grows as you place tiles. You can misplace one, but you cannot lose the evening.",
        notFor: "Anyone looking for an enemy or a contest.",
      },
      10017000: {
        fit: "After work, when you have energy for crops, not a boss.",
        session: "One in-game day is fifteen minutes. There is no timer on the evening.",
        evening: "A day closes. The whole game does not. You can leave without owing the game anything.",
        platforms: pc,
        why: "One in-game day is fifteen minutes. Water the crops and leave without owing the game anything.",
        notFor: "Anyone who wants pressure, or to finish the farm in one evening.",
      },
      10116753: {
        fit: "When you only have energy for something small.",
        session: "A short walk. There is no timer and no task list.",
        evening: "Yes. You can pause any minute, and there is no boss to remember.",
        platforms: pc,
        why: "A walk, not a task list. If you only have energy for something small, this is small.",
        notFor: "Anyone who wants a large game or a contest.",
      },
    },
  },
  "like-hades": {
    title: "Games like Hades",
    description:
      "Short runs where a loss is not the end of the evening: Hades, Slay the Spire, and Into the Breach.",
    intro:
      "People like Hades because a run is about an hour and a death does not erase the evening. These share that shape of time: sit down, finish an attempt, stand up. The myth is optional.",
    source,
    checked,
    games: {
      10113112: {
        fit: "Anyone who wants a run of about an hour, where a death does not erase the evening.",
        session: "One run is about an hour. It is combat, attempt after attempt.",
        evening:
          "One run, yes. The whole game in one evening, no. You can stop after a death and lose nothing.",
        platforms: pc,
        why: "One run is about an hour. You can stop after a death and lose nothing.",
        notFor: "Anyone who wants one continuous story without repeated attempts.",
      },
      10040477: {
        fit: "Anyone who wants Hades' rhythm of attempts, but a deck rather than combat.",
        session: "A climb takes about forty minutes. Your hands barely matter; your head does the work.",
        evening:
          "One attempt, yes. The whole game, no. A loss starts the next attempt instead of erasing the evening.",
        platforms: pc,
        why: "The same rhythm of attempts, but it is a deck, not a fight. A climb takes about forty minutes.",
        notFor: "Anyone who wants the same combat and the same story, not cards.",
      },
      10027117: {
        fit: "Anyone who wants something shorter than Hades: you see why you failed, then start the next map.",
        session: "About half an hour. The board is small, and the cost of a mistake is immediate.",
        evening: "One match, yes. This is not an hour-long action run.",
        platforms: pc,
        why: "Shorter than Hades and just as clear: you see why you failed, then start the next map.",
        notFor: "Anyone who wants an hour of action, as in Hades.",
      },
    },
  },
  "story-driven": {
    title: "Story-driven games",
    description:
      "Stories worth an evening: Disco Elysium, Outer Wilds, Return of the Obra Dinn, Hollow Knight, and Celeste.",
    intro:
      "A strong story here is a reason to keep the game on, not a twenty-minute clip between fights. These five tell stories in different ways, and each one is a reason to sit down today.",
    source,
    checked,
    games: {
      10026472: {
        fit: "Anyone who picks a game for the conversation, not the map.",
        session: "About three hours of writing in an evening.",
        evening: "A complete stretch of conversation, yes. The whole story in one evening, no.",
        platforms: pc,
        why: "Most of the evening is writing. Three hours disappear if you like conversation more than a map.",
        notFor: "Anyone who wants a cutscene action game, or a game with little reading.",
      },
      10011737: {
        fit: "Anyone who wants a story built from short loops, not from cutscenes.",
        session: "One loop is twenty-two minutes.",
        evening: "One loop, yes. The story is built from several loops.",
        platforms: pc,
        why: "One loop is twenty-two minutes, and the story is built from those loops. Stopping is the hard part.",
        notFor: "Anyone who wants a linear story told in cutscenes.",
      },
      10009643: {
        fit: "Anyone who wants to decide what happened.",
        session: "Working through the names and one book.",
        evening: "The case closes in a couple of evenings, not necessarily in one.",
        platforms: pc,
        why: "Sixty names and one book. You decide what happened, and the case closes in a couple of evenings.",
        notFor: "Anyone who wants the plot told in a cutscene.",
      },
      10014593: {
        fit: "Anyone who wants a large game rather than a short story. The plot is quiet.",
        session: "One visit to the world. This is a large game, and a session does not promise the ending.",
        evening: "It does not close in one evening. It does end, but it is not a short story.",
        platforms: pc,
        why: "If you want a large game rather than a short story. Quiet, beautiful, and it does end.",
        notFor:
          "Anyone who wants a one-evening story or a cutscene action game. It is not here because of a IGDB score.",
      },
      10026226: {
        fit: "Anyone who wants a story about a climb that does not work the first time.",
        session: "One stretch of the climb. The story is short.",
        evening:
          "The climb does not work the first time. One evening gives a fair piece of progress, not necessarily the credits.",
        platforms: pc,
        why: "A climb that does not work the first time. The story is short, and the progress feels fair.",
        notFor: "Anyone who wants a long story in writing, or a game without repeated attempts.",
      },
    },
  },
};
