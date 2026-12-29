'use client';

import { useState } from 'react';

import { Button, InputField, Select } from '@simplify-dev/ui';

import { EXPLORE_CATEGORIES } from '../../lib/explore-query';
import type { PublicAssetCategory } from '../../lib/public-registry';
import styles from '../../styles/explore.module.css';

export function ExploreFilters({
  query,
  publisher,
  category,
}: {
  readonly query: string;
  readonly publisher: string;
  readonly category: PublicAssetCategory | undefined;
}) {
  const [selectedCategory, setSelectedCategory] = useState(category ?? 'all');

  return (
    <form className={styles.filters} action="/explore" method="get">
      <InputField
        type="hidden"
        name="category"
        value={selectedCategory === 'all' ? '' : selectedCategory}
        slots={{ root: styles.hiddenField! }}
      />
      <InputField
        label="Search"
        type="search"
        name="q"
        placeholder="Search by name, publisher or capability"
        defaultValue={query}
        maxLength={100}
        size="md"
        slots={{
          root: styles.searchField!,
          label: styles.filterLabel!,
          control: styles.formControl!,
          input: styles.formInput!,
        }}
      />
      <div className={styles.categoryField}>
        <span id="category-filter-label">Category</span>
        <Select value={selectedCategory} onValueChange={setSelectedCategory}>
          <Select.Trigger
            aria-labelledby="category-filter-label"
            className={styles.categoryTrigger!}
          >
            <Select.Value placeholder="All categories" />
            <Select.Icon />
          </Select.Trigger>
          <Select.Content>
            {EXPLORE_CATEGORIES.map((item) => (
              <Select.Item key={item.value || 'all'} value={item.value || 'all'}>
                {item.label}
              </Select.Item>
            ))}
          </Select.Content>
        </Select>
      </div>
      <InputField
        label="Publisher"
        name="publisher"
        placeholder="Any publisher"
        defaultValue={publisher}
        maxLength={256}
        size="md"
        slots={{
          root: styles.publisherField!,
          label: styles.filterLabel!,
          control: styles.formControl!,
          input: styles.formInput!,
        }}
      />
      <Button type="submit" variant="primary" size="md" trailing="↗">
        Search
      </Button>
    </form>
  );
}
