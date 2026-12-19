import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { CalorieGapsService } from '../../core/calorie-gaps.service';
import { GapUsesComponent } from './gap-uses.component';

@Component({
  selector: 'app-calorie-gaps',
  standalone: true,
  imports: [DecimalPipe, MatIconModule, MatProgressSpinnerModule, GapUsesComponent],
  template: `
    <div class="adm-page">

      <div class="adm-page-head">
        <div>
          <h2 class="adm-page-title">Calorie gaps</h2>
          <div class="adm-page-sub">
            Recipe ingredients that get no calories because our list doesn't know the name or the unit,
            and misspelled names whose food we guessed.
          </div>
        </div>
      </div>

      @if (store.gaps(); as gaps) {
        @if (store.failed()) {
          <div class="stale">
            Couldn't refresh, so this may be out of date.
            <button class="adm-btn sm outline" (click)="store.load()">Retry</button>
          </div>
        }

        <!-- ── To confirm, or to add to our list ── -->
        @for (section of sections(); track section.title) {
          <div class="adm-card section">
            <div class="adm-card-head">
              <div>
                <div class="adm-card-title">{{ section.title }} <span class="count">{{ section.groups.length }}</span></div>
                <div class="adm-card-sub">{{ section.hint }}</div>
              </div>
            </div>
            @for (group of section.groups; track $index) {
              <div class="group">
                <div class="group-head">
                  <span class="group-label">{{ group.label }}</span>
                  @if (group.guess; as guess) {
                    <span class="guess">
                      <mat-icon>arrow_forward</mat-icon>
                      <span class="guess-name">{{ guess.name }}</span>
                      <span class="guess-food">{{ guess.food }}</span>
                    </span>
                  }
                  <span class="adm-badge neutral">
                    {{ group.uses.length }} {{ group.uses.length === 1 ? 'recipe row' : 'recipe rows' }}
                  </span>
                </div>
                <app-gap-uses [uses]="group.uses" />
              </div>
            }
          </div>
        } @empty {
          <div class="adm-card section all-good">
            <div class="adm-stat-icon success"><mat-icon>check</mat-icon></div>
            <div class="adm-card-title">Nothing to add or confirm</div>
            <div class="adm-card-sub">
              No recipe is missing calories because of an unknown name or unit, and no name was guessed.
              {{ gaps.checked_rows | number }} ingredients checked.
            </div>
          </div>
        }

        <!-- ── To fix in the recipe ── -->
        @if (gaps.recipe_mistakes.length > 0) {
          <div class="mistakes">
            <button class="mistakes-toggle" type="button" [attr.aria-expanded]="showMistakes()"
                    (click)="showMistakes.set(!showMistakes())">
              <mat-icon>{{ showMistakes() ? 'expand_less' : 'expand_more' }}</mat-icon>
              Mistakes in recipes ({{ gaps.recipe_mistakes.length }})
            </button>
            <div class="mistakes-hint">
              We know these foods, but the recipe gives no unit or one that can't be right, like a tea cup of pepper.
              There is nothing to add to our list.
            </div>
            @if (showMistakes()) {
              <div class="adm-card adm-card-pad"><app-gap-uses [uses]="gaps.recipe_mistakes" /></div>
            }
          </div>
        }
      } @else if (store.failed()) {
        <div class="adm-card adm-empty">
          Couldn't load the list. <button class="adm-btn sm outline" (click)="store.load()">Retry</button>
        </div>
      } @else {
        <div class="adm-card adm-loading"><mat-spinner diameter="40" /></div>
      }
    </div>
  `,
  styles: [`
    .section { margin-bottom: 16px; }
    .count { color: var(--ink-400); margin-left: 4px; font-feature-settings: 'tnum'; }

    .group { padding: 14px 20px; border-bottom: 1px solid var(--border); }
    .group:last-child { border-bottom: none; }
    .group-head { display: flex; flex-wrap: wrap; align-items: center; gap: 6px 10px; margin-bottom: 8px; }
    .group-label { font-size: 15px; font-weight: 700; color: var(--ink-900); overflow-wrap: anywhere; }
    .guess { display: inline-flex; flex-wrap: wrap; align-items: center; gap: 2px 6px; font-size: 14px; color: var(--ink-700); }
    .guess mat-icon { font-size: 16px; width: 16px; height: 16px; color: var(--ink-400); }
    .guess-name { font-weight: 600; overflow-wrap: anywhere; }
    .guess-food { font-size: 12.5px; color: var(--ink-400); }

    .all-good {
      display: flex; flex-direction: column; align-items: center; gap: 4px;
      padding: 40px 24px; text-align: center;
    }
    .all-good .adm-stat-icon { width: 36px; height: 36px; border-radius: 50%; margin-bottom: 6px; }

    .stale { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; margin-bottom: 12px; font-size: 13px; color: var(--warn); }

    .mistakes { margin-top: 24px; }
    .mistakes-toggle {
      display: inline-flex; align-items: center; gap: 4px; padding: 0; border: none; background: none;
      cursor: pointer; font: 600 13px var(--font-admin); color: var(--ink-500);
    }
    .mistakes-toggle:hover { color: var(--ink-900); }
    .mistakes-toggle mat-icon { font-size: 20px; width: 20px; height: 20px; }
    .mistakes-hint { margin: 2px 0 12px 24px; font-size: 12.5px; color: var(--ink-400); }
  `],
})
export class CalorieGapsComponent implements OnInit {
  readonly store = inject(CalorieGapsService);
  readonly showMistakes = signal(false);

  /** Guesses to confirm, and what can be added to our list. Empty sections are left out. */
  readonly sections = computed(() => {
    const gaps = this.store.gaps();
    if (!gaps) return [];
    return [
      {
        title: 'Guessed names',
        hint: 'One letter off a name we know, so they get the calories of the food after the arrow. '
          + 'To confirm, the spelling is added to our list in code, and then it leaves this list. '
          + 'If the food is wrong, the spelling is added with the right one.',
        groups: gaps.guessed_names ?? [],
      },
      { title: 'Unknown names', hint: 'We have no food for these.', groups: gaps.unknown_names },
      { title: 'Unknown units', hint: 'We know the food, but not this unit.', groups: gaps.unknown_units },
    ].filter((section) => section.groups.length > 0);
  });

  ngOnInit() { this.store.load(); }
}
