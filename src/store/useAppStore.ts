import { create } from 'zustand';
import type { NightShiftStage, Recipe } from '@/types';
import { recipes as initialRecipes } from '@/data/recipes';

interface AppState {
  currentStage: NightShiftStage;
  stageLabels: Record<NightShiftStage, string>;
  workStartTime: string;
  workEndTime: string;
  likedRecipeIds: Set<string>;
  favoriteRecipeIds: Set<string>;
  recipeLikes: Record<string, number>;
  recipes: Recipe[];
  setCurrentStage: (stage: NightShiftStage) => void;
  setWorkTime: (start: string, end: string) => void;
  toggleLike: (recipeId: string) => Promise<{ success: boolean; error?: string }>;
  toggleFavorite: (recipeId: string) => Promise<{ success: boolean; error?: string }>;
  isLiked: (recipeId: string) => boolean;
  isFavorited: (recipeId: string) => boolean;
  getRecipeLikes: (recipeId: string) => number;
  addSharedRecipe: (recipe: Recipe) => void;
  clearRecipeNewFlag: (recipeId: string) => void;
}

const simulateNetworkRequest = (): Promise<void> => {
  return new Promise((resolve, reject) => {
    setTimeout(() => {
      if (Math.random() < 0.1) {
        reject(new Error('网络异常'));
      } else {
        resolve();
      }
    }, 300);
  });
};

export const useAppStore = create<AppState>((set, get) => ({
  currentStage: 'mid',
  stageLabels: {
    early: '夜班初期',
    mid: '夜班中期',
    late: '夜班后期',
    pre_sleep: '睡前',
  },
  workStartTime: '22:00',
  workEndTime: '08:00',
  likedRecipeIds: new Set<string>(),
  favoriteRecipeIds: new Set<string>(),
  recipeLikes: initialRecipes.reduce((acc, r) => {
    acc[r.id] = r.likes;
    return acc;
  }, {} as Record<string, number>),
  recipes: initialRecipes,

  setCurrentStage: (stage) => set({ currentStage: stage }),
  setWorkTime: (start, end) => set({ workStartTime: start, workEndTime: end }),

  toggleLike: async (recipeId: string) => {
    const state = get();
    const isCurrentlyLiked = state.likedRecipeIds.has(recipeId);
    const currentLikes = state.recipeLikes[recipeId] ?? 0;

    const newLikedIds = new Set(state.likedRecipeIds);
    const newRecipeLikes = { ...state.recipeLikes };

    if (isCurrentlyLiked) {
      newLikedIds.delete(recipeId);
      newRecipeLikes[recipeId] = Math.max(0, currentLikes - 1);
    } else {
      newLikedIds.add(recipeId);
      newRecipeLikes[recipeId] = currentLikes + 1;
    }

    set({
      likedRecipeIds: newLikedIds,
      recipeLikes: newRecipeLikes,
    });

    try {
      await simulateNetworkRequest();
      return { success: true };
    } catch (err) {
      const revertLikedIds = new Set(state.likedRecipeIds);
      const revertRecipeLikes = { ...state.recipeLikes };
      set({
        likedRecipeIds: revertLikedIds,
        recipeLikes: revertRecipeLikes,
      });
      return { success: false, error: err instanceof Error ? err.message : '操作失败' };
    }
  },

  toggleFavorite: async (recipeId: string) => {
    const state = get();
    const isCurrentlyFavorited = state.favoriteRecipeIds.has(recipeId);

    const newFavoriteIds = new Set(state.favoriteRecipeIds);
    if (isCurrentlyFavorited) {
      newFavoriteIds.delete(recipeId);
    } else {
      newFavoriteIds.add(recipeId);
    }

    set({ favoriteRecipeIds: newFavoriteIds });

    try {
      await simulateNetworkRequest();
      return { success: true };
    } catch (err) {
      const revertFavoriteIds = new Set(state.favoriteRecipeIds);
      set({ favoriteRecipeIds: revertFavoriteIds });
      return { success: false, error: err instanceof Error ? err.message : '操作失败' };
    }
  },

  isLiked: (recipeId: string) => get().likedRecipeIds.has(recipeId),
  isFavorited: (recipeId: string) => get().favoriteRecipeIds.has(recipeId),
  getRecipeLikes: (recipeId: string) => get().recipeLikes[recipeId] ?? 0,

  addSharedRecipe: (recipe: Recipe) => {
    const state = get();
    set({
      recipes: [recipe, ...state.recipes],
      recipeLikes: { ...state.recipeLikes, [recipe.id]: recipe.likes },
    });
  },

  clearRecipeNewFlag: (recipeId: string) => {
    const state = get();
    set({
      recipes: state.recipes.map((r) =>
        r.id === recipeId ? { ...r, isNew: false } : r
      ),
    });
  },
}));
