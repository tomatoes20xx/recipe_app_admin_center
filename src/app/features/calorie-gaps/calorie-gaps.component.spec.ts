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
const twoGuesses: CalorieGaps = {
  ...nothingToAdd,
  guessed_names: [
    {
      label: 'კარტოფლი',
      guess: { name: 'კარტოფილი', food: 'potato' },
      uses: [use('ჩიფსები', 'კარტოფლი', 'კგ', 'guessed_name'), use('პიურე', '0.500 კგ დაჭრილი კარტოფლი', 'კგ', 'guessed_name')],
    },
    { label: 'მაიომეზი', guess: { name: 'მაიონეზი', food: 'mayonnaise' }, uses: [use('სალათი', 'მაიომეზი', 'ს/კ', 'guessed_name')] },
  ],
};
const guessesAndGaps: CalorieGaps = { ...threeToAdd, guessed_names: twoGuesses.guessed_names };

function render(component: typeof CalorieGapsComponent | typeof ShellComponent, gaps: CalorieGaps): HTMLElement {
  TestBed.resetTestingModule(); // some tests render twice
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

  it('lists guessed names first, with what each was taken for and how to confirm it', () => {
    const el = render(CalorieGapsComponent, guessesAndGaps);
    expect([...el.querySelectorAll('.adm-card-title')].map((t) => t.textContent?.trim())).toEqual([
      'Guessed names 2', 'Unknown names 2', 'Unknown units 1',
    ]);
    const first = el.querySelector('.group')!;
    expect(first.querySelector('.group-label')?.textContent).toBe('კარტოფლი');
    expect(first.querySelector('.guess-name')?.textContent).toBe('კარტოფილი');
    expect(first.querySelector('.guess-food')?.textContent).toBe('potato');
    expect(first.textContent).toContain('0.500 კგ დაჭრილი კარტოფლი');
    expect(el.textContent).toContain('the spelling is added to our list in code, and then it leaves this list');
  });

  it('says there is nothing to add when only recipe mistakes are left', () => {
    const el = render(CalorieGapsComponent, nothingToAdd);
    expect(el.textContent).toContain('Nothing to add or confirm');
    expect(el.textContent).toContain('1,798');
    expect(el.querySelector('.group')).toBeNull();
  });

  it('counts what to add in the sidebar and the bottom bar', () => {
    expect(badges(render(ShellComponent, threeToAdd))).toEqual(['3', '3']);
  });

  it('counts guesses in the menu, since each needs a look', () => {
    expect(badges(render(ShellComponent, twoGuesses))).toEqual(['2', '2']);
    expect(badges(render(ShellComponent, guessesAndGaps))).toEqual(['5', '5']);
  });

  it('shows no count when there is nothing to add', () => {
    expect(badges(render(ShellComponent, nothingToAdd))).toEqual([]);
  });

  it('works with a backend that sends no guesses yet', () => {
    const { guessed_names, ...older } = guessesAndGaps;
    expect(guessed_names?.length).toBe(2);
    expect(badges(render(ShellComponent, older))).toEqual(['3', '3']);
    const el = render(CalorieGapsComponent, older);
    expect(el.textContent).not.toContain('Guessed names');
    expect(el.querySelectorAll('.group').length).toBe(3);
  });
});
