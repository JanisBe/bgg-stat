import {
  ChangeDetectionStrategy,
  Component,
  inject,
  input,
  output,
} from '@angular/core';
import { I18nService } from './i18n';
import { DataPoint } from './models';
import { BggAuthService } from './bgg-auth.service';
import { GameBggDetailsComponent } from './game-bgg-details.component';

@Component({
  selector: 'app-selected-game-preview',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [GameBggDetailsComponent],
  template: `
    @if (game(); as g) {
      <div class="preview-panel sheet" [class.dark-theme]="isDarkMode()">
        <div class="card-header">
          <div class="title-group">
            <h3 class="game-title">{{ g.objectname || g.name }}</h3>
            @if (g.originalname && g.originalname !== g.objectname && g.originalname !== g.name) {
              <div class="original-title">{{ g.originalname }}</div>
            }
          </div>
          <button
            type="button"
            class="close-btn"
            (click)="close.emit()"
            [attr.aria-label]="t.close"
            [title]="t.close"
          >
            <svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <line x1="18" y1="6" x2="6" y2="18"/>
              <line x1="6" y1="6" x2="18" y2="18"/>
            </svg>
          </button>
        </div>

        <div class="badges-row">
          @if (g.average || g.y) {
            <div class="stat-badge rating-badge">
              <svg class="badge-icon star-icon" aria-hidden="true" width="12" height="12" viewBox="0 0 24 24" fill="currentColor">
                <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>
              </svg>
              <span class="badge-label">{{ t.rating }}:</span>
              <span class="badge-value num">{{ formatDecimal(g.average || g.y) }}</span>
            </div>
          }

          @if (g.avgweight || g.x) {
            <div class="stat-badge weight-badge" [class]="getWeightClass(g.avgweight || g.x)">
              <svg class="badge-icon" aria-hidden="true" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="m16 16 3-8 3 8c-.87.65-1.92 1-3 1s-2.13-.35-3-1Z"/>
                <path d="m2 16 3-8 3 8c-.87.65-1.92 1-3 1s-2.13-.35-3-1Z"/>
                <path d="M7 21h10"/>
                <path d="M12 3v18"/>
                <path d="M3 7h2c2 0 5-1 7-2 2 1 5 2 7 2h2"/>
              </svg>
              <span class="badge-label">{{ t.weight }}:</span>
              <span class="badge-value num">{{ formatDecimal(g.avgweight || g.x) }}/5</span>
            </div>
          }

          @if (g.rank && g.rank !== '0' && g.rank !== 0) {
            <div class="stat-badge rank-badge">
              <svg class="badge-icon" aria-hidden="true" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6"/>
                <path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18"/>
                <path d="M4 22h16"/>
                <path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22"/>
                <path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22"/>
                <path d="M18 2H6v7a6 6 0 0 0 12 0V2Z"/>
              </svg>
              <span class="badge-value num">#{{ g.rank }}</span>
            </div>
          }

          @if (g.minplayers || g.maxplayers) {
            <div class="stat-badge players-badge">
              <svg class="badge-icon" aria-hidden="true" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/>
                <circle cx="9" cy="7" r="4"/>
                <path d="M22 21v-2a4 4 0 0 0-3-3.87"/>
                <path d="M16 3.13a4 4 0 0 1 0 7.75"/>
              </svg>
              <span class="badge-value num">
                {{ formatPlayers(g.minplayers, g.maxplayers) }}
                @if (g.bggbestplayers) {
                  <span class="best-players" title="BGG Best">({{ g.bggbestplayers }})</span>
                }
              </span>
            </div>
          }

          @if (g.playingtime) {
            <div class="stat-badge time-badge">
              <svg class="badge-icon" aria-hidden="true" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <circle cx="12" cy="12" r="10"/>
                <polyline points="12 6 12 12 16 14"/>
              </svg>
              <span class="badge-value num">{{ g.playingtime }} {{ t.minutes }}</span>
            </div>
          }

          @if (g.yearpublished && g.yearpublished !== '0') {
            <div class="stat-badge year-badge">
              <svg class="badge-icon" aria-hidden="true" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <rect width="18" height="18" x="3" y="4" rx="2" ry="2"/>
                <line x1="16" x2="16" y1="2" y2="6"/>
                <line x1="8" x2="8" y1="2" y2="6"/>
                <line x1="3" x2="21" y1="10" y2="10"/>
              </svg>
              <span class="badge-value num">{{ g.yearpublished }}</span>
            </div>
          }
        </div>

        @if (authService.hasToken()) {
          <app-game-bgg-details [objectId]="g.objectid" [showNoTokenHint]="false" />
        }

        <div class="card-footer">
          @if (g.objectid) {
            <button
              type="button"
              class="bgg-btn"
              (click)="openBgg.emit(g.objectid)"
            >
              <span>{{ t.openInBgg }}</span>
              <svg class="external-icon" aria-hidden="true" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/>
                <polyline points="15 3 21 3 21 9"/>
                <line x1="10" y1="14" x2="21" y2="3"/>
              </svg>
            </button>
          }
        </div>
      </div>
    }
  `,
  styles: [`
    .preview-panel {
      margin-top: var(--space-sm);
      padding: var(--space-md);
      background: var(--color-sheet);
      border: var(--rule-bar) solid var(--color-rule-2);
      border-radius: var(--radius-card);
      font-family: var(--font-body);
      color: var(--color-ink);
    }

    .card-header {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      gap: var(--space-md);
    }

    .title-group {
      flex: 1;
      min-width: 0;
    }

    .game-title {
      margin: 0;
      font-family: var(--font-display);
      font-size: var(--text-lg);
      font-weight: 600;
      letter-spacing: var(--tracking-display);
      color: var(--color-ink);
      line-height: 1.25;
      overflow-wrap: break-word;
    }

    .original-title {
      margin-top: var(--space-3xs);
      font-size: var(--text-sm);
      color: var(--color-muted);
      font-style: italic;
    }

    .close-btn {
      background: transparent;
      border: var(--rule-hair) solid transparent;
      cursor: pointer;
      color: var(--color-muted);
      padding: var(--space-2xs);
      border-radius: var(--radius-pill);
      display: flex;
      align-items: center;
      justify-content: center;

      &:hover {
        background: var(--color-paper-2);
        color: var(--color-ink);
      }

      &:focus-visible {
        outline: 2px solid var(--color-focus);
      }
    }

    .badges-row {
      display: flex;
      flex-wrap: wrap;
      gap: var(--space-xs);
      margin: var(--space-sm) 0;
    }

    .stat-badge {
      display: inline-flex;
      align-items: center;
      gap: var(--space-2xs);
      padding: var(--space-3xs) var(--space-xs);
      border-radius: var(--radius-pill);
      background: var(--color-paper-2);
      border: var(--rule-hair) solid var(--color-rule);
      font-size: var(--text-xs);
      color: var(--color-ink);
    }

    .badge-icon {
      flex-shrink: 0;
      color: var(--color-muted);
    }

    .star-icon {
      color: var(--color-accent);
    }

    .badge-label {
      color: var(--color-muted);
    }

    .badge-value {
      font-weight: 600;
      color: var(--color-ink);
    }

    .weight-light {
      background: color-mix(in oklab, var(--color-success) 12%, var(--color-paper-2));
      border-color: var(--color-success);
    }

    .weight-medium {
      background: var(--color-paper-2);
      border-color: var(--color-rule-2);
    }

    .weight-heavy {
      background: color-mix(in oklab, var(--color-accent) 12%, var(--color-paper-2));
      border-color: var(--color-accent);
    }

    .card-footer {
      display: flex;
      justify-content: flex-end;
      margin-top: var(--space-md);
      padding-top: var(--space-xs);
      border-top: var(--rule-hair) solid var(--color-rule);
    }

    .bgg-btn {
      display: inline-flex;
      align-items: center;
      gap: var(--space-xs);
      background: var(--color-accent);
      color: var(--color-accent-ink);
      border: var(--rule-hair) solid var(--color-accent);
      padding: var(--space-xs) var(--space-md);
      border-radius: var(--radius-pill);
      font-family: var(--font-display);
      font-size: var(--text-sm);
      font-weight: 600;
      letter-spacing: var(--tracking-display);
      cursor: pointer;

      &:hover {
        background: var(--color-accent-2);
      }

      &:focus-visible {
        outline: 2px solid var(--color-focus);
        outline-offset: 2px;
      }
    }
  `],
})
export class SelectedGamePreviewComponent {
  private readonly i18n = inject(I18nService);
  get t() { return this.i18n.t(); }
  readonly authService = inject(BggAuthService);

  readonly game = input<DataPoint | null>(null);
  readonly isDarkMode = input<boolean>(false);

  readonly close = output<void>();
  readonly openBgg = output<string | number>();

  formatDecimal(val: any): string {
    const num = typeof val === 'number' ? val : Number.parseFloat(val);
    if (Number.isNaN(num)) return '' + val;
    return num.toFixed(2);
  }

  formatPlayers(min: any, max: any): string {
    if (!min && !max) return '';
    if (min && max && min === max) return `${min}`;
    if (min && max) return `${min} - ${max}`;
    return `${min || max}`;
  }

  getWeightClass(weight: any): string {
    const num = typeof weight === 'number' ? weight : Number.parseFloat(weight);
    if (Number.isNaN(num)) return 'weight-medium';
    if (num < 2.0) return 'weight-light';
    if (num > 3.2) return 'weight-heavy';
    return 'weight-medium';
  }
}
