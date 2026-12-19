import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { ApiService } from '../../core/api.service';
import { AuthService } from '../../core/auth.service';
import { CalorieGaps, CalorieGapUse } from '../../core/models';
import { ShellComponent } from '../../layout/shell.component';
import { CalorieGapsComponent } from './calorie-gaps.component';

function use(recipe_title: string, ingredient: string, unit: string, reason: CalorieGapUse['reason']): CalorieGapUse {
  return { recipe_id: recipe_title, recipe_title, author_username: 'nino', ingredient, quantity: 1, unit, reason };
}

const mistakes = [use('ბაქლავა', 'ვანილი', 'ჩ/ჭ', 'unit_mismatch')];
const nothingToAdd: CalorieGaps = { checked_rows: 1798, unknown_names: [], unknown_units: [], recipe_mistakes: mistakes };
const threeToAdd: CalorieGaps = {
  ...nothingToAdd,
  unknown_names: [
    { label: 'აბრაკადაბრა', uses: [1, 2, 3, 4, 5, 6].map((n) => use(`რეცეპტი ${n}`, 'აბრაკადაბრა', 'ცალი', 'unknown_name')) },
    { label: 'ვცხრ', uses: [use('სუპი', 'ვცხრ', 'გრამი', 'unknown_name')] },
  ],
  unknown_units: [{ label: 'ტომარა', uses: [use('პური', 'ფქვილი', 'ტომარა', 'unknown_unit')] }],
};

function render(component: typeof CalorieGapsComponent | typeof ShellComponent, gaps: CalorieGaps): HTMLElement {
  TestBed.configureTestingModule({
    providers: [
      provideRouter([]),
      { provide: ApiService, useValue: { getCalorieGaps: () => of(gaps) } },
      { provide: AuthService, useValue: { token: () => null, logout: () => {} } },
    ],
  });
  const fixture = TestBed.createComponent<CalorieGapsComponent | ShellComponent>(component);
  fixture.detectChanges();
  return fixture.nativeElement;
}

const badges = (el: HTMLElement) => [...el.querySelectorAll('.nav-count')].map((b) => b.textContent);

describe('Calorie gaps', () => {
  it('lists unknown names and units, and keeps recipe mistakes folded', () => {
    const el = render(CalorieGapsComponent, threeToAdd);
    expect([...el.querySelectorAll('.group-label')].map((l) => l.textContent)).toEqual(['აბრაკადაბრა', 'ვცხრ', 'ტომარა']);
    expect(el.querySelectorAll('.use').length).toBe(5 + 1 + 1);
    expect(el.textContent).toContain('Show all 6');
    expect(el.textContent).toContain('Mistakes in recipes (1)');
    expect(el.textContent).not.toContain('ბაქლავა');
  });

  it('says there is nothing to add when only recipe mistakes are left', () => {
    const el = render(CalorieGapsComponent, nothingToAdd);
    expect(el.textContent).toContain('Nothing to add');
    expect(el.textContent).toContain('1,798');
    expect(el.querySelector('.group')).toBeNull();
  });

  it('counts what to add in the sidebar and the bottom bar', () => {
    expect(badges(render(ShellComponent, threeToAdd))).toEqual(['3', '3']);
  });

  it('shows no count when there is nothing to add', () => {
    expect(badges(render(ShellComponent, nothingToAdd))).toEqual([]);
  });
});
