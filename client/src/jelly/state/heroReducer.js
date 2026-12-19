/**
 * Committed state of the jelly and the pieces split off from it.
 * Transient drag progress lives in refs inside the scene, never here.
 */
import { ROLE_IDS, ROLES, PIECE_ORDER, nextRoleId, nextPiece, pieceInfo } from '../data/roles.js';

const name = (id) => pieceInfo(id)?.short ?? id;
const roleName = (id) => ROLES[id]?.label ?? id;

export const MAX_MODULES = 8;

export const initialHeroState = {
  mainRole: 'ai',
  modules: [], // { id, roleId, slot }
  activeModuleId: null,
  nextId: 1,
  // Last change, for the aria-live status line.
  status: '',
};

/** Room for every piece of a screen's deck, and never less than the default. */
export const capFor = (order) => Math.max(MAX_MODULES, order?.length ?? 0);

function freeSlot(modules, cap = MAX_MODULES) {
  for (let s = 0; s < cap; s += 1) {
    if (!modules.some((m) => m.slot === s)) return s;
  }
  return -1;
}

/**
 * Next piece to pull out. With a screen's own deck (`order`), the first one
 * not already out; otherwise the first stack piece that is not the main shape.
 */
function pickModuleRole(state, order) {
  const out = (id) => state.modules.some((m) => m.roleId === id);
  if (order) return order.find((id) => !out(id)) ?? null;
  return PIECE_ORDER.find((id) => id !== state.mainRole && !out(id)) ?? PIECE_ORDER[0];
}

export function heroReducer(state, action) {
  switch (action.type) {
    case 'SET_MAIN_ROLE': {
      if (!ROLE_IDS.includes(action.roleId) || action.roleId === state.mainRole) return state;
      return { ...state, mainRole: action.roleId, activeModuleId: null, status: `Jelly reshaped into ${roleName(action.roleId)}.` };
    }
    case 'CYCLE': {
      const step = action.step ?? 1;
      const active = state.modules.find((m) => m.id === state.activeModuleId);
      if (active) {
        const taken = state.modules.filter((m) => m.id !== active.id).map((m) => m.roleId);
        const roleId = nextPiece(active.roleId, step, taken, action.order ?? PIECE_ORDER);
        return {
          ...state,
          modules: state.modules.map((m) => (m.id === active.id ? { ...m, roleId } : m)),
          status: `Piece reshaped into ${name(roleId)}.`,
        };
      }
      const mainRole = nextRoleId(state.mainRole, step);
      return { ...state, mainRole, status: `Jelly reshaped into ${roleName(mainRole)}.` };
    }
    case 'DETACH': {
      const slot = freeSlot(state.modules, capFor(action.order));
      if (slot < 0) return { ...state, status: 'Everything is already out. Merge one back first.' };
      const allowed = action.order ?? PIECE_ORDER;
      const roleId = action.roleId && allowed.includes(action.roleId) ? action.roleId : pickModuleRole(state, action.order);
      if (!roleId) return { ...state, status: 'Everything is already out. Merge one back first.' };
      const id = `m${state.nextId}`;
      return {
        ...state,
        modules: [...state.modules, { id, roleId, slot }],
        activeModuleId: id,
        nextId: state.nextId + 1,
        status: `Split off a ${name(roleId)} piece.`,
      };
    }
    case 'SELECT_MODULE': {
      const id = action.id && state.modules.some((m) => m.id === action.id) ? action.id : null;
      if (id === state.activeModuleId) return state;
      return { ...state, activeModuleId: id };
    }
    case 'RETURN_MODULE': {
      const target = state.modules.find((m) => m.id === action.id);
      if (!target) return state;
      return {
        ...state,
        modules: state.modules.filter((m) => m.id !== action.id),
        activeModuleId: state.activeModuleId === action.id ? null : state.activeModuleId,
        status: `Merged the ${name(target.roleId)} piece back in.`,
      };
    }
    case 'REASSEMBLE': {
      if (state.modules.length === 0) return state;
      return { ...state, modules: [], activeModuleId: null, status: 'All pieces merged back into one jelly.' };
    }
    default:
      return state;
  }
}

/** Role whose word and description the hero is currently showing. */
export function focusedRole(state) {
  const active = state.modules.find((m) => m.id === state.activeModuleId);
  return active ? active.roleId : state.mainRole;
}
