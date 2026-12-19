import { Injectable, computed, inject, signal } from '@angular/core';
import { ApiService } from './api.service';
import { CalorieGaps } from './models';

/** The calorie gaps, shared by the menu count and the Calorie gaps page. */
@Injectable({ providedIn: 'root' })
export class CalorieGapsService {
  private api = inject(ApiService);

  readonly gaps = signal<CalorieGaps | null>(null);
  readonly loading = signal(false);
  readonly failed = signal(false);

  /** Names and units to add to our calorie list, and guesses to confirm. Recipe mistakes don't count. */
  readonly toAdd = computed(() => {
    const gaps = this.gaps();
    return gaps ? gaps.unknown_names.length + gaps.unknown_units.length + (gaps.guessed_names?.length ?? 0) : 0;
  });

  /** Refreshes the list. The menu and the page both call this, so a running request is reused. */
  load() {
    if (this.loading()) return;
    this.loading.set(true);
    this.failed.set(false);
    this.api.getCalorieGaps().subscribe({
      next: (gaps) => {
        this.gaps.set(gaps);
        this.loading.set(false);
      },
      error: () => {
        this.failed.set(true);
        this.loading.set(false);
      },
    });
  }
}
