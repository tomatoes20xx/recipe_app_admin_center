import { Component, computed, input, signal } from '@angular/core';
import { CalorieGapUse } from '../../core/models';

const FIRST = 5;

/** Recipe rows with a gap: the recipe, its author and the ingredient as the recipe writes it. */
@Component({
  selector: 'app-gap-uses',
  standalone: true,
  template: `
    @for (use of shown(); track $index) {
      <div class="use">
        <div class="recipe">
          <span class="recipe-title">{{ use.recipe_title }}</span>
          <span class="adm-muted">by &#64;{{ use.author_username ?? 'unknown' }}</span>
        </div>
        <div class="typed">
          <span class="amount">{{ use.quantity }} {{ use.unit || '(no unit)' }}</span>
          {{ use.ingredient }}
        </div>
      </div>
    }
    @if (uses().length > first) {
      <button class="more" type="button" (click)="all.set(!all())">
        {{ all() ? 'Show fewer' : 'Show all ' + uses().length }}
      </button>
    }
  `,
  styles: [`
    :host { display: flex; flex-direction: column; gap: 8px; }
    .use {
      display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
      gap: 2px 16px; align-items: baseline; font-size: 13px; overflow-wrap: anywhere;
    }
    .recipe { display: flex; flex-wrap: wrap; gap: 0 8px; align-items: baseline; }
    .recipe-title { font-weight: 600; color: var(--ink-700); }
    .recipe .adm-muted { font-size: 12px; }
    .typed { color: var(--ink-700); }
    .amount { color: var(--ink-400); margin-right: 4px; }
    .more {
      align-self: flex-start; border: none; background: none; padding: 0; cursor: pointer;
      font: 600 12px var(--font-admin); color: var(--info);
    }
    .more:hover { text-decoration: underline; }

    @media (max-width: 640px) {
      .use { grid-template-columns: minmax(0, 1fr); }
    }
  `],
})
export class GapUsesComponent {
  readonly uses = input.required<CalorieGapUse[]>();
  readonly all = signal(false);
  readonly first = FIRST;
  readonly shown = computed(() => (this.all() ? this.uses() : this.uses().slice(0, FIRST)));
}
