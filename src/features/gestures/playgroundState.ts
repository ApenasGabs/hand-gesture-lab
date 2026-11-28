import type { NavigationCommand } from "./types";

export type PlaygroundScreenId =
  | "menu"
  | "reader"
  | "player"
  | "checklist"
  | "calibration";

export interface TrackItem {
  id: string;
  title: string;
  artist: string;
  duration: string;
}

export interface ChecklistEntry {
  id: string;
  label: string;
  done: boolean;
}

export interface PlaygroundState {
  screen: PlaygroundScreenId;
  menuIndex: number;
  readerIndex: number;
  bookmarkedLine: number | null;
  trackIndex: number;
  playingTrackId: string | null;
  checklistIndex: number;
  checklist: readonly ChecklistEntry[];
  validatedCommands: readonly NavigationCommand[];
}

export type PlaygroundAction =
  | { type: "COMMAND"; command: NavigationCommand }
  | { type: "OPEN_SCREEN"; screen: Exclude<PlaygroundScreenId, "menu">; menuIndex: number }
  | { type: "TOGGLE_TRACK"; index: number; trackId: string }
  | { type: "TOGGLE_CHECKLIST_ITEM"; index: number }
  | { type: "RESET_CALIBRATION" };

export const MENU_SCREEN_ORDER: readonly Exclude<PlaygroundScreenId, "menu">[] =
  ["reader", "player", "checklist", "calibration"];

export const READER_SECTIONS: readonly string[] = [
  "1. Introducao — Posicione a mao a cerca de 40 a 70 cm da camera com iluminacao frontal suave.",
  "2. Compasso A — Mantenha Polegar para Baixo por 320 ms para avancar para a proxima linha.",
  "3. Compasso B — Segure Polegar para Baixo para ativar a rolagem automatica continua.",
  "4. Refrao — Use Sinal de V ou Punho fechado (Enter) para destacar o compasso atual.",
  "5. Ponte — Use Polegar para Cima para revisar o compasso anterior sem soltar o instrumento.",
  "6. Finalizacao — Mostre a Mao Aberta (Voltar) para retornar ao menu principal.",
];

export const TRACK_LIST: readonly TrackItem[] = [
  {
    id: "t1",
    title: "Song of Storms (Ocarina Arrangement)",
    artist: "Hyrule Acoustic",
    duration: "02:14",
  },
  {
    id: "t2",
    title: "Lost Woods Lo-Fi Study",
    artist: "Kokiri Beats",
    duration: "03:08",
  },
  {
    id: "t3",
    title: "Gerudo Valley Fingerstyle",
    artist: "Canyon Duo",
    duration: "02:51",
  },
  {
    id: "t4",
    title: "Zelda Lullaby Ambient",
    artist: "Temple Strings",
    duration: "03:42",
  },
];

export const INITIAL_CHECKLIST: readonly ChecklistEntry[] = [
  { id: "c1", label: "Posicionar webcam 1.3 MP na altura do monitor", done: true },
  { id: "c2", label: "Testar comando Cima (Polegar para cima)", done: false },
  { id: "c3", label: "Testar comando Baixo (Polegar para baixo)", done: false },
  { id: "c4", label: "Confirmar acao com Enter (Sinal V ou Punho)", done: false },
];

export const ALL_COMMANDS: readonly NavigationCommand[] = [
  "UP",
  "DOWN",
  "ENTER",
  "BACK",
];

/**
 * Cria o estado inicial do Playground de Navegacao
 *
 * @returns Estado inicial pronto para interacao
 */
export const createInitialPlaygroundState = (): PlaygroundState => ({
  screen: "menu",
  menuIndex: 0,
  readerIndex: 0,
  bookmarkedLine: 0,
  trackIndex: 0,
  playingTrackId: "t1",
  checklistIndex: 0,
  checklist: INITIAL_CHECKLIST,
  validatedCommands: [],
});

/**
 * Redutor puro de navegacao do Playground controlado por gestos, teclado ou simulador
 *
 * @param state - Estado atual do playground
 * @param action - Acao disparada
 * @returns Novo estado calculado de forma imutavel
 */
export const playgroundReducer = (
  state: PlaygroundState,
  action: PlaygroundAction,
): PlaygroundState => {
  if (action.type === "OPEN_SCREEN") {
    return {
      ...state,
      menuIndex: action.menuIndex,
      screen: action.screen,
    };
  }

  if (action.type === "TOGGLE_TRACK") {
    return {
      ...state,
      trackIndex: action.index,
      playingTrackId:
        state.playingTrackId === action.trackId ? null : action.trackId,
    };
  }

  if (action.type === "TOGGLE_CHECKLIST_ITEM") {
    return {
      ...state,
      checklistIndex: action.index,
      checklist: state.checklist.map((item, idx) =>
        idx === action.index ? { ...item, done: !item.done } : item,
      ),
    };
  }

  if (action.type === "RESET_CALIBRATION") {
    return {
      ...state,
      validatedCommands: [],
    };
  }

  const command = action.command;
  const nextValidated = state.validatedCommands.includes(command)
    ? state.validatedCommands
    : [...state.validatedCommands, command];

  if (state.screen === "menu") {
    if (command === "UP") {
      return {
        ...state,
        validatedCommands: nextValidated,
        menuIndex:
          (state.menuIndex - 1 + MENU_SCREEN_ORDER.length) %
          MENU_SCREEN_ORDER.length,
      };
    }
    if (command === "DOWN") {
      return {
        ...state,
        validatedCommands: nextValidated,
        menuIndex: (state.menuIndex + 1) % MENU_SCREEN_ORDER.length,
      };
    }
    if (command === "ENTER") {
      const targetScreen = MENU_SCREEN_ORDER[state.menuIndex] ?? "reader";
      return {
        ...state,
        validatedCommands: nextValidated,
        screen: targetScreen,
      };
    }
    return {
      ...state,
      validatedCommands: nextValidated,
    };
  }

  if (command === "BACK") {
    return {
      ...state,
      validatedCommands: nextValidated,
      screen: "menu",
    };
  }

  if (state.screen === "reader") {
    if (command === "UP") {
      return {
        ...state,
        validatedCommands: nextValidated,
        readerIndex: Math.max(0, state.readerIndex - 1),
      };
    }
    if (command === "DOWN") {
      return {
        ...state,
        validatedCommands: nextValidated,
        readerIndex: Math.min(
          READER_SECTIONS.length - 1,
          state.readerIndex + 1,
        ),
      };
    }
    if (command === "ENTER") {
      return {
        ...state,
        validatedCommands: nextValidated,
        bookmarkedLine:
          state.bookmarkedLine === state.readerIndex
            ? null
            : state.readerIndex,
      };
    }
  }

  if (state.screen === "player") {
    if (command === "UP") {
      return {
        ...state,
        validatedCommands: nextValidated,
        trackIndex:
          (state.trackIndex - 1 + TRACK_LIST.length) % TRACK_LIST.length,
      };
    }
    if (command === "DOWN") {
      return {
        ...state,
        validatedCommands: nextValidated,
        trackIndex: (state.trackIndex + 1) % TRACK_LIST.length,
      };
    }
    if (command === "ENTER") {
      const selected = TRACK_LIST[state.trackIndex];
      return {
        ...state,
        validatedCommands: nextValidated,
        playingTrackId:
          selected && state.playingTrackId !== selected.id
            ? selected.id
            : null,
      };
    }
  }

  if (state.screen === "checklist") {
    if (command === "UP") {
      return {
        ...state,
        validatedCommands: nextValidated,
        checklistIndex:
          (state.checklistIndex - 1 + state.checklist.length) %
          state.checklist.length,
      };
    }
    if (command === "DOWN") {
      return {
        ...state,
        validatedCommands: nextValidated,
        checklistIndex: (state.checklistIndex + 1) % state.checklist.length,
      };
    }
    if (command === "ENTER") {
      return {
        ...state,
        validatedCommands: nextValidated,
        checklist: state.checklist.map((item, idx) =>
          idx === state.checklistIndex ? { ...item, done: !item.done } : item,
        ),
      };
    }
  }

  if (
    state.screen === "calibration" &&
    command === "ENTER" &&
    nextValidated.length === ALL_COMMANDS.length
  ) {
    return {
      ...state,
      validatedCommands: [],
    };
  }

  return {
    ...state,
    validatedCommands: nextValidated,
  };
};
