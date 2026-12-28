import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  effect,
  inject,
  input,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Subscription } from 'rxjs';
import { I18nService } from './i18n';
import { BggAuthService } from './bgg-auth.service';
import { BggApiService } from './bgg-api.service';
import { BggThingDetails } from './bgg-xml/bgg-xml.models';

@Component({
  selector: 'app-game-bgg-details',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="bgg-details-container">
      @if (!authService.hasToken()) {
        @if (showNoTokenHint()) {
          <div class="bgg-no-token-banner">
            <svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <circle cx="12" cy="12" r="10"/>
              <line x1="12" y1="8" x2="12" y2="12"/>
              <line x1="12" y1="16" x2="12.01" y2="16"/>
            </svg>
            <span>{{ t.bggTokenRequiredHint }}</span>
          </div>
        }
      } @else if (isLoading()) {
        <div class="bgg-loading-indicator">
          <span class="loading-spinner"></span>
          <span>{{ t.loadingBggData }}</span>
        </div>
      } @else if (error(); as errorMsg) {
        <div class="bgg-error-banner">
          <svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/>
            <line x1="12" y1="9" x2="12" y2="13"/>
            <line x1="12" y1="17" x2="12.01" y2="17"/>
          </svg>
          <span>{{ errorMsg }}</span>
          <button type="button" class="retry-btn" (click)="retry()" [title]="'Retry'">
            <svg aria-hidden="true" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M21.5 2v6h-6"/>
              <path d="M21.34 15.57a10 10 0 1 1-.57-8.38l5.67-5.67"/>
            </svg>
          </button>
        </div>
      } @else if (bggDetails(); as details) {
        <div class="bgg-details-content">
          <div class="bgg-main-info">
            @if (details.thumbnail || details.image) {
              <div class="cover-wrapper">
                <img
                  [src]="details.thumbnail || details.image"
                  [alt]="details.primaryName"
                  class="game-cover"
                  loading="lazy"
                />
              </div>
            }

            <div class="bgg-text-info">
              <div class="meta-top-row">
                <div class="meta-left-col">
                  @if (details.designers.length > 0) {
                    <div class="meta-row">
                      <span class="meta-label">{{ t.designers }}:</span>
                      <span class="meta-value">
                        @for (des of details.designers; track des.id; let last = $last) {
                          <a
                            [href]="'https://boardgamegeek.com/boardgamedesigner/' + des.id"
                            target="_blank"
                            rel="noopener noreferrer"
                            class="designer-link"
                            [title]="des.name"
                            (click)="$event.stopPropagation()"
                          >{{ des.name }}</a>@if (!last) {, }
                        }
                      </span>
                    </div>
                  }
                </div>

                @if (details.categories.length > 0) {
                  <div class="meta-right-col">
                    <div class="meta-tags categories-tags">
                      @for (cat of details.categories; track cat.id) {
                        <a
                          [href]="'https://boardgamegeek.com/boardgamecategory/' + cat.id"
                          target="_blank"
                          rel="noopener noreferrer"
                          class="meta-pill category-pill category-link"
                          [title]="cat.name"
                          (click)="$event.stopPropagation()"
                        >
                          <span>{{ cat.name }}</span>
                        </a>
                      }
                    </div>
                  </div>
                }
              </div>

              @if (details.mechanics.length > 0) {
                <div class="mechanics-row">
                  <span class="meta-label">{{ t.mechanics }}:</span>
                  <div class="meta-tags">
                    @for (mech of details.mechanics; track mech.id) {
                      <a
                        [href]="'https://boardgamegeek.com/boardgamemechanic/' + mech.id"
                        target="_blank"
                        rel="noopener noreferrer"
                        class="meta-pill mechanic-pill mechanic-link"
                        [title]="mech.name"
                        (click)="$event.stopPropagation()"
                      >
                        <span>{{ mech.name }}</span>
                      </a>
                    }
                  </div>
                </div>
              }
            </div>
          </div>

          @if (details.playerCountPoll || details.playerAgePoll) {
            <div class="polls-grid">
              @if (details.playerCountPoll; as poll) {
                <div class="poll-panel">
                  <div class="poll-header">
                    <span class="poll-title">{{ t.playerCountPoll }}</span>
                    @if (poll.bestWith) {
                      <span class="poll-badge best-badge">{{ poll.bestWith }}</span>
                    }
                  </div>

                  <div class="poll-bars-list">
                    @for (row of poll.results; track row.numPlayers) {
                      <div class="poll-bar-row">
                        <span class="poll-row-label">
                          <span class="num">{{ row.numPlayers }}</span>
                          <svg class="inline-user-icon" aria-hidden="true" width="10" height="10" viewBox="0 0 24 24" fill="currentColor">
                            <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/>
                            <circle cx="9" cy="7" r="4"/>
                          </svg>
                        </span>
                        <div
                          class="stacked-bar-track"
                          [title]="row.numPlayers + ': ' + row.best + ' ' + t.pollBest + ', ' + row.recommended + ' ' + t.pollRecommended + ', ' + row.notRecommended + ' ' + t.pollNotRecommended"
                        >
                          @if (row.bestPercent > 0) {
                            <div class="bar-segment bar-best" [style.width.%]="row.bestPercent"></div>
                          }
                          @if (row.recommendedPercent > 0) {
                            <div class="bar-segment bar-rec" [style.width.%]="row.recommendedPercent"></div>
                          }
                          @if (row.notRecommendedPercent > 0) {
                            <div class="bar-segment bar-not" [style.width.%]="row.notRecommendedPercent"></div>
                          }
                        </div>
                        <span class="poll-row-value num">
                          @if (row.bestPercent > 0) {
                            <span class="val-best">{{ row.bestPercent }}%</span>
                          } @else if (row.recommendedPercent > 0) {
                            <span class="val-rec">{{ row.recommendedPercent }}%</span>
                          } @else {
                            <span class="val-muted">—</span>
                          }
                        </span>
                      </div>
                    }
                  </div>

                  <div class="poll-legend">
                    <span class="legend-item"><span class="legend-dot dot-best"></span>{{ t.pollBest }}</span>
                    <span class="legend-item"><span class="legend-dot dot-rec"></span>{{ t.pollRecommended }}</span>
                    <span class="legend-item"><span class="legend-dot dot-not"></span>{{ t.pollNotRecommended }}</span>
                  </div>
                </div>
              }

              @if (details.playerAgePoll; as agePoll) {
                <div class="poll-panel">
                  <div class="poll-header">
                    <span class="poll-title">{{ t.playerAgePoll }}</span>
                    @if (agePoll.suggestedAge) {
                      <span class="poll-badge age-badge">{{ t.communitySuggested }}: {{ agePoll.suggestedAge }}</span>
                    }
                  </div>

                  <div class="poll-bars-list">
                    @for (row of agePoll.results; track row.age) {
                      <div class="poll-bar-row">
                        <span class="poll-row-label num">{{ row.age }}+</span>
                        <div
                          class="age-bar-track"
                          [title]="row.age + ' lat: ' + row.numVotes + ' ' + t.votes + ' (' + row.percentage + '%)'"
                        >
                          <div
                            class="age-bar-fill"
                            [class.top-age]="row.age + '+' === agePoll.suggestedAge"
                            [style.width.%]="row.percentage"
                          ></div>
                        </div>
                        <span class="poll-row-value num">
                          <span [class.val-best]="row.age + '+' === agePoll.suggestedAge">{{ row.percentage }}%</span>
                        </span>
                      </div>
                    }
                  </div>
                </div>
              }
            </div>
          }
        </div>
      }
    </div>
  `,
  styles: [`
    :host {
      --poll-best: var(--color-accent);
      --poll-rec: oklch(62% 0.10 220);
      --poll-not: var(--color-rule);
    }

    :host-context(.dark-theme) {
      --poll-rec: oklch(52% 0.09 220);
    }

    .bgg-details-container {
      margin-top: var(--space-sm);
      padding-top: var(--space-sm);
      border-top: var(--rule-hair) solid var(--color-rule);
      cursor: default;
    }

    .bgg-no-token-banner {
      display: flex;
      align-items: center;
      gap: var(--space-xs);
      padding: var(--space-xs) var(--space-sm);
      background: var(--color-paper-2);
      border: var(--rule-hair) dashed var(--color-rule-2);
      border-radius: var(--radius-card);
      font-size: var(--text-xs);
      color: var(--color-muted);
    }

    .bgg-loading-indicator {
      display: flex;
      align-items: center;
      gap: var(--space-xs);
      font-size: var(--text-sm);
      color: var(--color-muted);
      padding: var(--space-sm) 0;
    }

    .loading-spinner {
      width: 14px;
      height: 14px;
      border: 2px solid var(--color-rule);
      border-top-color: var(--color-accent);
      border-radius: 50%;
      animation: spin 0.8s linear infinite;
    }

    @keyframes spin {
      to { transform: rotate(360deg); }
    }

    .bgg-error-banner {
      display: flex;
      align-items: center;
      gap: var(--space-xs);
      padding: var(--space-xs) var(--space-sm);
      background: var(--color-error-bg);
      color: var(--color-error);
      border: var(--rule-hair) solid var(--color-error);
      border-radius: var(--radius-pill);
      font-size: var(--text-sm);
    }

    .retry-btn {
      background: transparent;
      border: var(--rule-hair) solid var(--color-error);
      color: var(--color-error);
      border-radius: var(--radius-pill);
      padding: var(--space-3xs) var(--space-2xs);
      cursor: pointer;
      display: inline-flex;
      align-items: center;

      &:focus-visible {
        outline: 2px solid var(--color-focus);
      }
    }

    .bgg-details-content {
      display: flex;
      flex-direction: column;
      gap: var(--space-md);
    }

    .bgg-main-info {
      display: flex;
      gap: var(--space-md);
      align-items: flex-start;
    }

    .cover-wrapper {
      flex-shrink: 0;
    }

    .game-cover {
      width: 72px;
      height: 72px;
      object-fit: cover;
      border-radius: var(--radius-card);
      border: var(--rule-hair) solid var(--color-rule-2);
    }

    .bgg-text-info {
      flex: 1;
      min-width: 0;
      display: flex;
      flex-direction: column;
      gap: var(--space-2xs);
    }

    .meta-top-row {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      gap: var(--space-sm);
      flex-wrap: wrap;
    }

    .meta-left-col {
      flex: 1;
      min-width: 160px;
    }

    .meta-row {
      font-size: var(--text-sm);
      line-height: 1.4;
      color: var(--color-ink-2);
    }

    .meta-label {
      font-weight: 600;
      color: var(--color-ink);
      margin-right: var(--space-2xs);
    }

    .designer-link {
      color: var(--color-ink);
      text-decoration: underline;
      text-underline-offset: 0.15em;

      &:hover {
        color: var(--color-accent);
      }

      &:focus-visible {
        outline: 2px solid var(--color-focus);
      }
    }

    .mechanics-row {
      display: flex;
      align-items: center;
      gap: var(--space-xs);
      flex-wrap: wrap;
    }

    .meta-tags {
      display: flex;
      flex-wrap: wrap;
      gap: var(--space-2xs);
    }

    .meta-pill {
      font-family: var(--font-display);
      font-size: var(--text-xs);
      font-weight: 500;
      letter-spacing: var(--tracking-display);
      padding: var(--space-3xs) var(--space-xs);
      border-radius: var(--radius-pill);
      text-decoration: none;
      background: var(--color-paper-2);
      color: var(--color-ink);
      border: var(--rule-hair) solid var(--color-rule);

      &:hover {
        background: var(--color-paper-3);
        color: var(--color-accent);
      }

      &:focus-visible {
        outline: 2px solid var(--color-focus);
      }
    }

    .polls-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(260px, 1fr));
      gap: var(--space-md);
      margin-top: var(--space-xs);
    }

    .poll-panel {
      padding-top: var(--space-xs);
      border-top: var(--rule-hair) solid var(--color-rule-2);
      display: flex;
      flex-direction: column;
      gap: var(--space-xs);
    }

    .poll-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: var(--space-xs);
    }

    .poll-title {
      font-family: var(--font-display);
      font-weight: 600;
      font-size: var(--text-xs);
      letter-spacing: var(--tracking-display);
      color: var(--color-muted);
      text-transform: uppercase;
    }

    .poll-badge {
      font-family: var(--font-outlier);
      font-size: var(--text-xs);
      padding: var(--space-3xs) var(--space-2xs);
      border-radius: var(--radius-pill);
      background: var(--color-paper-2);
      border: var(--rule-hair) solid var(--color-rule);
    }

    .best-badge {
      color: var(--color-success);
      border-color: var(--color-success);
    }

    .age-badge {
      color: var(--color-ink);
    }

    .poll-bars-list {
      display: flex;
      flex-direction: column;
      gap: var(--space-2xs);
    }

    .poll-bar-row {
      display: flex;
      align-items: center;
      gap: var(--space-xs);
      font-size: var(--text-xs);
    }

    .poll-row-label {
      min-width: 44px;
      font-family: var(--font-outlier);
      color: var(--color-ink-2);
      display: inline-flex;
      align-items: center;
      gap: 2px;
    }

    .inline-user-icon {
      color: var(--color-muted);
    }

    .stacked-bar-track, .age-bar-track {
      flex: 1;
      height: 8px;
      background: var(--color-paper-2);
      border-radius: var(--radius-pill);
      overflow: hidden;
      display: flex;
    }

    .bar-segment {
      height: 100%;
    }

    .bar-best {
      background: var(--poll-best);
    }

    .bar-rec {
      background: var(--poll-rec);
    }

    .bar-not {
      background: var(--poll-not);
    }

    .age-bar-fill {
      height: 100%;
      background: var(--poll-rec);
      border-radius: var(--radius-pill);
    }

    .age-bar-fill.top-age {
      background: var(--poll-best);
    }

    .poll-row-value {
      min-width: 38px;
      text-align: right;
      font-family: var(--font-outlier);
      color: var(--color-ink);
    }

    .val-best {
      font-weight: 600;
      color: var(--color-accent);
    }

    .val-rec {
      color: var(--color-ink);
    }

    .val-muted {
      color: var(--color-muted);
    }

    .poll-legend {
      display: flex;
      gap: var(--space-md);
      font-size: var(--text-xs);
      color: var(--color-muted);
      padding-top: var(--space-2xs);
      border-top: var(--rule-hair) solid var(--color-rule);
    }

    .legend-item {
      display: inline-flex;
      align-items: center;
      gap: var(--space-2xs);
    }

    .legend-dot {
      width: 8px;
      height: 8px;
      border-radius: 50%;
    }

    .dot-best { background: var(--poll-best); }
    .dot-rec { background: var(--poll-rec); }
    .dot-not { background: var(--poll-not); }
  `]
})
export class GameBggDetailsComponent {
  private readonly i18n = inject(I18nService);
  get t() { return this.i18n.t(); }
  readonly authService = inject(BggAuthService);
  readonly bggApiService = inject(BggApiService);
  private readonly destroyRef = inject(DestroyRef);

  readonly objectId = input<string | number | null | undefined>(null);
  readonly showNoTokenHint = input<boolean>(true);

  readonly bggDetails = signal<BggThingDetails | null>(null);
  readonly isLoading = signal<boolean>(false);
  readonly error = signal<string | null>(null);

  private activeRequestSub?: Subscription;

  constructor() {
    effect(() => {
      const rawId = this.objectId();
      const id = rawId ? Number(rawId) : null;
      const hasToken = this.authService.hasToken();

      if (!id || Number.isNaN(id) || !hasToken) {
        this.activeRequestSub?.unsubscribe();
        this.activeRequestSub = undefined;
        this.bggDetails.set(null);
        this.isLoading.set(false);
        this.error.set(null);
        return;
      }

      this.fetchBggDetails(id);
    });
  }

  fetchBggDetails(objectId: number): void {
    this.activeRequestSub?.unsubscribe();
    this.isLoading.set(true);
    this.error.set(null);

    this.activeRequestSub = this.bggApiService
      .getThingDetails(objectId)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (details) => {
          this.bggDetails.set(details);
          this.isLoading.set(false);
        },
        error: () => {
          this.error.set(this.t.fetchBggError);
          this.isLoading.set(false);
        },
      });
  }

  retry(): void {
    const rawId = this.objectId();
    const id = rawId ? Number(rawId) : null;
    if (id && !Number.isNaN(id)) {
      this.fetchBggDetails(id);
    }
  }
}
