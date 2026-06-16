import React, { useState, useMemo, useCallback } from 'react';
import { View, Text, ScrollView, Image, Button } from '@tarojs/components';
import Taro, { useRouter, useDidShow } from '@tarojs/taro';
import classnames from 'classnames';
import styles from './index.module.scss';
import { useAppStore } from '@/store/useAppStore';
import RecipeCard from '@/components/RecipeCard';
import type { Recipe } from '@/types';

const stageIconMap: Record<string, string> = {
  early: '🌆',
  mid: '🌙',
  late: '🌌',
  pre_sleep: '😴',
};

const RecipeDetailPage: React.FC = () => {
  const router = useRouter();
  const { id } = router.params;

  const recipes = useAppStore((s) => s.recipes);
  const likedRecipeIds = useAppStore((s) => s.likedRecipeIds);
  const favoriteRecipeIds = useAppStore((s) => s.favoriteRecipeIds);
  const recipeLikes = useAppStore((s) => s.recipeLikes);
  const toggleLike = useAppStore((s) => s.toggleLike);
  const toggleFavorite = useAppStore((s) => s.toggleFavorite);

  const [likeLoading, setLikeLoading] = useState(false);
  const [favoriteLoading, setFavoriteLoading] = useState(false);
  const [showRetryToast, setShowRetryToast] = useState<null | 'like' | 'favorite'>(null);

  const recipe = useMemo(() => recipes.find((r) => r.id === id), [recipes, id]);
  const liked = id ? likedRecipeIds.has(id) : false;
  const favorited = id ? favoriteRecipeIds.has(id) : false;
  const likeCount = id ? (recipeLikes[id] ?? 0) : 0;

  const recommendedRecipes = useMemo(() => {
    if (!recipe) return [];
    return recipes
      .filter(
        (r) =>
          r.id !== recipe.id &&
          r.suitableStage.some((s) => recipe.suitableStage.includes(s))
      )
      .slice(0, 5);
  }, [recipes, recipe]);

  useDidShow(() => {
    console.log('[RecipeDetailPage] 页面显示，食谱ID:', id);
  });

  const handleLike = useCallback(async () => {
    if (!id || likeLoading) return;
    setLikeLoading(true);
    setShowRetryToast(null);

    const result = await toggleLike(id);
    setLikeLoading(false);

    if (!result.success) {
      setShowRetryToast('like');
      Taro.showToast({
        title: `点赞失败：${result.error}`,
        icon: 'none',
        duration: 2000,
      });
      setTimeout(() => setShowRetryToast(null), 3000);
    }
  }, [id, likeLoading, toggleLike]);

  const handleFavorite = useCallback(async () => {
    if (!id || favoriteLoading) return;
    setFavoriteLoading(true);
    setShowRetryToast(null);

    const result = await toggleFavorite(id);
    setFavoriteLoading(false);

    if (!result.success) {
      setShowRetryToast('favorite');
      Taro.showToast({
        title: `收藏失败：${result.error}`,
        icon: 'none',
        duration: 2000,
      });
      setTimeout(() => setShowRetryToast(null), 3000);
    } else {
      Taro.showToast({
        title: favorited ? '已取消收藏' : '已加入收藏',
        icon: 'none',
        duration: 1500,
      });
    }
  }, [id, favoriteLoading, favorited, toggleFavorite]);

  const handleRecipeClick = (r: Recipe) => {
    Taro.redirectTo({
      url: `/pages/recipe-detail/index?id=${r.id}`,
    });
  };

  const handleBack = () => {
    Taro.navigateBack();
  };

  if (!recipe) {
    return (
      <ScrollView className={styles.page} scrollY>
        <View className={styles.placeholder}>
          <Text className={styles.icon}>🍳</Text>
          <Text className={styles.title}>食谱不存在</Text>
          <Button className={styles.backBtn} onClick={handleBack}>
            返回列表
          </Button>
        </View>
      </ScrollView>
    );
  }

  return (
    <View className={styles.page}>
      <ScrollView className={styles.scroll} scrollY>
        <View className={styles.coverWrap}>
          <Image
            src={recipe.coverImage}
            mode="aspectFill"
            className={styles.cover}
            onError={(e) => console.error('[RecipeDetail] 封面加载失败:', e.detail)}
          />
          <View className={styles.backBtnWrap} onClick={handleBack}>
            <Text className={styles.backIcon}>←</Text>
          </View>
          <View className={classnames(styles.categoryTag, styles[recipe.category])}>
            <Text>{recipe.categoryLabel}</Text>
          </View>
        </View>

        <View className={styles.content}>
          <View className={styles.header}>
            <Text className={styles.name}>{recipe.name}</Text>
            <Text className={styles.description}>{recipe.description}</Text>
            <View className={styles.stageTags}>
              {recipe.suitableStage.map((stage, idx) => (
                <View key={stage} className={styles.stageTag}>
                  <Text className={styles.stageIcon}>
                    {stageIconMap[stage] || '🌙'}
                  </Text>
                  <Text className={styles.stageLabel}>
                    {recipe.suitableStageLabels[idx]}
                  </Text>
                </View>
              ))}
            </View>
          </View>

          {recipe.author && (
            <View className={styles.authorSection}>
              <Image
                src={recipe.author.avatar}
                mode="aspectFill"
                className={styles.authorAvatar}
              />
              <View className={styles.authorInfo}>
                <Text className={styles.authorName}>{recipe.author.name}</Text>
                <Text className={styles.authorWorkplace}>{recipe.author.workplace}</Text>
              </View>
              {recipe.isShared && (
                <View className={styles.sharedBadge}>
                  <Text>工友分享</Text>
                </View>
              )}
            </View>
          )}

          <View className={styles.section}>
            <View className={styles.sectionHeader}>
              <Text className={styles.sectionIcon}>🥗</Text>
              <Text className={styles.sectionTitle}>食材清单</Text>
            </View>
            {recipe.ingredients.length > 0 ? (
              <View className={styles.ingredientList}>
                {recipe.ingredients.map((ing, idx) => (
                  <View key={idx} className={styles.ingredientItem}>
                    <Text className={styles.ingredientDot}>•</Text>
                    <Text className={styles.ingredientText}>{ing}</Text>
                  </View>
                ))}
              </View>
            ) : (
              <View className={styles.emptyTip}>
                <Text>暂无食材信息</Text>
              </View>
            )}
          </View>

          <View className={styles.section}>
            <View className={styles.sectionHeader}>
              <Text className={styles.sectionIcon}>👨‍🍳</Text>
              <Text className={styles.sectionTitle}>制作步骤</Text>
            </View>
            {recipe.steps.length > 0 ? (
              <View className={styles.stepList}>
                {recipe.steps.map((step, idx) => (
                  <View key={idx} className={styles.stepItem}>
                    <View className={styles.stepNumber}>
                      <Text>{idx + 1}</Text>
                    </View>
                    <View className={styles.stepContent}>
                      <Text className={styles.stepText}>{step}</Text>
                    </View>
                  </View>
                ))}
              </View>
            ) : (
              <View className={styles.emptyTip}>
                <Text>暂无制作步骤</Text>
              </View>
            )}
          </View>

          <View className={styles.section}>
            <View className={styles.sectionHeader}>
              <Text className={styles.sectionIcon}>📊</Text>
              <Text className={styles.sectionTitle}>营养成分</Text>
              <Text className={styles.sectionSubtitle}>（每份）</Text>
            </View>
            <View className={styles.nutritionTable}>
              <View className={styles.nutritionRow}>
                <View className={classnames(styles.nutritionCell, styles.nutritionHeader)}>
                  <Text className={styles.nutritionIcon}>🔥</Text>
                  <Text className={styles.nutritionLabel}>热量</Text>
                </View>
                <View className={styles.nutritionCell}>
                  <Text className={styles.nutritionValue}>{recipe.nutrition.calories}</Text>
                  <Text className={styles.nutritionUnit}>kcal</Text>
                </View>
              </View>
              <View className={styles.nutritionRow}>
                <View className={classnames(styles.nutritionCell, styles.nutritionHeader)}>
                  <Text className={styles.nutritionIcon}>🥩</Text>
                  <Text className={styles.nutritionLabel}>蛋白质</Text>
                </View>
                <View className={styles.nutritionCell}>
                  <Text className={styles.nutritionValue}>{recipe.nutrition.protein}</Text>
                  <Text className={styles.nutritionUnit}>g</Text>
                </View>
              </View>
              <View className={styles.nutritionRow}>
                <View className={classnames(styles.nutritionCell, styles.nutritionHeader)}>
                  <Text className={styles.nutritionIcon}>🍞</Text>
                  <Text className={styles.nutritionLabel}>碳水</Text>
                </View>
                <View className={styles.nutritionCell}>
                  <Text className={styles.nutritionValue}>{recipe.nutrition.carbs}</Text>
                  <Text className={styles.nutritionUnit}>g</Text>
                </View>
              </View>
            </View>
          </View>

          {recommendedRecipes.length > 0 && (
            <View className={styles.recommendSection}>
              <View className={styles.sectionHeader}>
                <Text className={styles.sectionIcon}>✨</Text>
                <Text className={styles.sectionTitle}>同阶段推荐</Text>
              </View>
              <ScrollView className={styles.recommendScroll} scrollX>
                {recommendedRecipes.map((r) => (
                  <View key={r.id} className={styles.recommendCard}>
                    <RecipeCard recipe={r} onClick={handleRecipeClick} />
                  </View>
                ))}
              </ScrollView>
            </View>
          )}

          <View className={styles.bottomSpacer} />
        </View>
      </ScrollView>

      <View className={styles.bottomBar}>
        <View
          className={classnames(
            styles.actionBtn,
            liked && styles.liked,
            likeLoading && styles.loading,
            showRetryToast === 'like' && styles.retry
          )}
          onClick={handleLike}
        >
          <Text className={styles.actionIcon}>{liked ? '❤️' : '🤍'}</Text>
          <Text className={styles.actionText}>{likeCount}</Text>
          {showRetryToast === 'like' && (
            <View className={styles.retryTip}>
              <Text>点击重试</Text>
            </View>
          )}
        </View>

        <View
          className={classnames(
            styles.actionBtn,
            favorited && styles.favorited,
            favoriteLoading && styles.loading,
            showRetryToast === 'favorite' && styles.retry
          )}
          onClick={handleFavorite}
        >
          <Text className={styles.actionIcon}>{favorited ? '⭐' : '☆'}</Text>
          <Text className={styles.actionText}>{favorited ? '已收藏' : '收藏'}</Text>
          {showRetryToast === 'favorite' && (
            <View className={styles.retryTip}>
              <Text>点击重试</Text>
            </View>
          )}
        </View>
      </View>
    </View>
  );
};

export default RecipeDetailPage;
