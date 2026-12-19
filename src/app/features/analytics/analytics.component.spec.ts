import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Subject, of } from 'rxjs';
import { ApiService } from '../../core/api.service';
import { AnalyticsStats, StatsBucket, StatsRange } from '../../core/models';
import { AnalyticsComponent } from './analytics.component';

const OVERVIEW_KEY = 'admin_analytics_overview_range';
const BUCKETS: Record<StatsRange, StatsBucket> = { today: 'hour', '7d': 'day', '30d': 'day', '90d': 'week', all: 'month' };

/** `inRange`: events per type in the range. Types left out are still listed with 0, as the backend does. */
function statsFor(key: StatsRange, inRange: Record<string, number>, period = { events: 0, active_users: 0, recipes: 0, signups: 0 }): AnalyticsStats {
  const allTime = { view: 5200, search: 900, signup_complete: 120, email_verify_complete: 80, onboarding_complete: 300, report: 2 };
  return {
    range: { key, bucket: BUCKETS[key], tz: 'Asia/Tbilisi', start: '2026-12-13T20:00:00.000Z' },
    period,
    series: [{ start: '2026-12-19T00:00', counts: inRange }],
    overall: { total_events: 6602, unique_users: 210, unique_recipes: 198, events_last_24h: 41, events_last_7d: 333, events_last_30d: 1500 },
    by_type: Object.entries(allTime).map(([event_type, total]) => ({ event_type, total, last_24h: 1, last_7d: 2, in_range: inRange[event_type] ?? 0 })),
    top_recipes: [],
    platforms: { ios: 30, android: 90, unknown: 10 },
  };
}

const week = statsFor('7d', { search: 40, view: 250, signup_complete: 10, email_verify_complete: 5, onboarding_complete: 12 }, { events: 317, active_users: 23, recipes: 61, signups: 10 });
const today = statsFor('today', { view: 7 }, { events: 7, active_users: 3, recipes: 5, signups: 0 });
const all = statsFor('all', { view: 5200, search: 900, signup_complete: 120, email_verify_complete: 80, onboarding_complete: 300, report: 2 }, { events: 6602, active_users: 210, recipes: 198, signups: 130 });

describe('Analytics overview timeframe', () => {
  let fixture: ComponentFixture<AnalyticsComponent>;
  let el: HTMLElement;
  let requests: { range: StatsRange; response: Subject<AnalyticsStats> }[];
  let eventRanges: StatsRange[];

  function render() {
    requests = [];
    eventRanges = [];
    TestBed.configureTestingModule({
      providers: [{
        provide: ApiService,
        useValue: {
          getAnalyticsStats: (range: StatsRange) => {
            const response = new Subject<AnalyticsStats>();
            requests.push({ range, response });
            return response;
          },
          getAnalyticsEvents: (p: { range: StatsRange }) => {
            eventRanges.push(p.range);
            return of({ items: [], next_cursor: null });
          },
          getFunnel: () => of({ total_users: 0, had_view: 0, had_like: 0, had_save: 0, had_cook: 0 }),
          getCohorts: () => of({ group: 'week', count: 12, tz: 'UTC', periods: 0, cohorts: [], average: [] }),
        },
      }],
    });
    fixture = TestBed.createComponent(AnalyticsComponent);
    el = fixture.nativeElement;
    fixture.detectChanges();
  }

  const text = (node: Element | null | undefined) => node?.textContent?.replace(/\s+/g, ' ').trim() ?? '';
  const click = (selector: string, name: string) => {
    const button = [...el.querySelectorAll<HTMLButtonElement>(selector)].find((b) => text(b) === name);
    if (!button) throw new Error(`No "${name}" button`);
    button.click();
    fixture.detectChanges();
  };
  const pick = (name: string) => click('.seg-btn', name);
  const openTab = (name: string) => click('.adm-tab', name);
  const answer = (i: number, stats: AnalyticsStats) => { requests[i].response.next(stats); fixture.detectChanges(); };
  const picked = () => text(el.querySelector('.seg-btn.active'));
  const card = (title: string) =>
    [...el.querySelectorAll('.adm-card')].find((c) => text(c.querySelector('.adm-card-title')) === title)!;
  const statCards = () =>
    [...el.querySelectorAll('.adm-stat-card')].map((c) => [text(c.querySelector('.adm-stat-value')), text(c.querySelector('.adm-stat-foot'))]);

  beforeEach(() => localStorage.clear());

  it('opens on the last 7 days and shows only numbers from that range', () => {
    render();
    expect(requests.map((r) => r.range)).toEqual(['7d']);
    answer(0, week);

    expect(picked()).toBe('7 days');
    expect(statCards()).toEqual([
      ['317', 'Last 7 days · 6.6K all time'],
      ['23', 'Last 7 days · 210 all time'],
      ['61', 'Last 7 days · 198 all time'],
      ['41', '333 in the last 7 days'],
    ]);
    expect(text(card('Activity'))).toContain('Events per day, last 7 days');
    for (const title of ['Signup funnel', 'Top recipes', 'Events by type']) {
      expect(text(card(title).querySelector('.adm-badge'))).toBe('Last 7 days');
    }
    expect([...card('Signup funnel').querySelectorAll('.funnel-val')].map(text)).toEqual(['10', '5 50%', '12 120%']);
    expect([...card('Events by type').querySelectorAll('.type-name')].map(text)).toEqual([
      'View', 'Search', 'Onboarding Complete', 'Signup Complete', 'Email Verify Complete',
    ]);
    expect(text(card('Platform breakdown'))).toContain('130 registered users, all time');
  });

  it('asks for the picked range and relabels everything once it arrives', () => {
    render();
    answer(0, week);
    pick('Today');
    expect(requests.map((r) => r.range)).toEqual(['7d', 'today']);

    // Still the week's numbers, so still the week's labels.
    expect(picked()).toBe('Today');
    expect(statCards()[0]).toEqual(['317', 'Last 7 days · 6.6K all time']);
    expect(el.querySelector('.reloading')).not.toBeNull();

    answer(1, today);
    expect(el.querySelector('.reloading')).toBeNull();
    expect(statCards()[0]).toEqual(['7', 'Today · 6.6K all time']);
    expect(text(card('Activity'))).toContain('Events per hour, today');
    expect(text(card('Signup funnel'))).toContain('No signups in this period');

    pick('All time');
    answer(2, all);
    expect(statCards()[0]).toEqual(['6.6K', 'All time']);
    expect(text(card('Activity'))).toContain('Events per month, all time');
  });

  it('never shows an older response over a newer one', () => {
    render();
    pick('All time');
    pick('Today');
    answer(2, today);
    answer(1, all);
    answer(0, week);
    expect(statCards()[0]).toEqual(['7', 'Today · 6.6K all time']);

    pick('All time');
    pick('7 days');
    requests[3].response.error(new Error('late failure'));
    fixture.detectChanges();
    expect(text(el)).not.toContain('Failed to load analytics');
    answer(4, week);
    expect(statCards()[0][0]).toBe('317');
  });

  it('offers a retry when a range fails to load', () => {
    render();
    answer(0, week);
    pick('90 days');
    requests[1].response.error(new Error('offline'));
    fixture.detectChanges();
    expect(text(el)).toContain('Failed to load analytics');
    click('.adm-btn', 'Retry');
    expect(requests.map((r) => r.range)).toEqual(['7d', '90d', '90d']);
  });

  it('remembers its own range, apart from the events log', () => {
    localStorage.setItem('admin_events_range', '90d');
    localStorage.setItem('admin_overview_range', 'all');
    render();
    pick('30 days');
    expect(localStorage.getItem(OVERVIEW_KEY)).toBe('30d');
    expect(localStorage.getItem('admin_events_range')).toBe('90d');
    expect(localStorage.getItem('admin_overview_range')).toBe('all');
    expect(eventRanges).toEqual(['90d']);

    openTab('Events log');
    expect(picked()).toBe('90 days');
    pick('Today');
    expect(eventRanges).toEqual(['90d', 'today']);
    expect(requests.length).toBe(2);
    openTab('Overview');
    expect(picked()).toBe('30 days');

    TestBed.resetTestingModule();
    render();
    expect(requests.map((r) => r.range)).toEqual(['30d']);
  });

  it('keeps every event type in the events log filter', () => {
    render();
    answer(0, week);
    pick('Today');
    const everyType = ['All', 'Email Verify Complete', 'Onboarding Complete', 'Report', 'Search', 'Signup Complete', 'View'];
    const chips = () => [...el.querySelectorAll('.adm-chip')].map(text);

    openTab('Events log');
    expect(chips()).toEqual(everyType); // while the new range loads
    answer(1, today);
    expect(chips()).toEqual(everyType);
  });

  it('leaves the timeframe on the Retention tab to the cohort section', () => {
    render();
    const headButtons = () => [...el.querySelectorAll('.adm-page-head button')].map(text);

    openTab('Retention');
    expect(el.querySelector('app-range-picker')).toBeNull();
    expect(headButtons()).toEqual(['Export']);
    expect(el.querySelector('app-cohort-grid select[aria-label="Time frame"]')).not.toBeNull();

    for (const tab of ['Overview', 'Events log']) {
      openTab(tab);
      expect(headButtons()).toEqual(['Today', '7 days', '30 days', '90 days', 'All time', 'Export']);
    }
  });
});
