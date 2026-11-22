import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { of, throwError } from 'rxjs';
import { GameBggDetailsComponent } from './game-bgg-details.component';
import { BGG_API_TOKEN_STORAGE_KEY } from './bgg-auth.service';
import { BggApiService } from './bgg-api.service';
import { BggThingDetails } from './bgg-xml/bgg-xml.models';

describe('GameBggDetailsComponent', () => {
  beforeEach(async () => {
    localStorage.clear();
    await TestBed.configureTestingModule({
      imports: [GameBggDetailsComponent],
      providers: [provideHttpClient()],
    }).compileComponents();
  });

  afterEach(() => {
    localStorage.clear();
  });

  it('should create the component', () => {
    const fixture = TestBed.createComponent(GameBggDetailsComponent);
    expect(fixture.componentInstance).toBeTruthy();
  });

  it('should show no-token banner when token is absent and showNoTokenHint is true', () => {
    const fixture = TestBed.createComponent(GameBggDetailsComponent);
    fixture.componentRef.setInput('objectId', 12345);
    fixture.componentRef.setInput('showNoTokenHint', true);
    fixture.detectChanges();

    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('.bgg-no-token-banner')).toBeTruthy();
  });

  it('should not show no-token banner when showNoTokenHint is false', () => {
    const fixture = TestBed.createComponent(GameBggDetailsComponent);
    fixture.componentRef.setInput('objectId', 12345);
    fixture.componentRef.setInput('showNoTokenHint', false);
    fixture.detectChanges();

    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('.bgg-no-token-banner')).toBeNull();
  });

  it('should fetch and display BGG details when token is configured', () => {
    localStorage.setItem(BGG_API_TOKEN_STORAGE_KEY, 'test-token');

    const fakeDetails: BggThingDetails = {
      id: 26997,
      type: 'boardgame',
      primaryName: '1989: Dawn of Freedom',
      alternateNames: ['1989: Jesień Narodów'],
      thumbnail: 'https://example.com/thumb.jpg',
      image: 'https://example.com/image.jpg',
      categories: [{ id: 1069, name: 'Cold War' }],
      mechanics: [{ id: 2080, name: 'Area Majority' }],
      families: [],
      designers: [{ id: 123, name: 'Jason Matthews' }],
      artists: [],
      publishers: [],
      playerCountPoll: {
        totalVotes: 50,
        bestWith: 'Best with 2 players',
        results: [
          {
            numPlayers: '2',
            best: 45,
            recommended: 5,
            notRecommended: 0,
            totalVotes: 50,
            bestPercent: 90,
            recommendedPercent: 10,
            notRecommendedPercent: 0,
          },
        ],
      },
      playerAgePoll: {
        totalVotes: 30,
        suggestedAge: '14+',
        results: [
          {
            age: '14',
            numVotes: 25,
            percentage: 83,
          },
        ],
      },
    };

    const bggApiService = TestBed.inject(BggApiService);
    spyOn(bggApiService, 'getThingDetails').and.returnValue(of(fakeDetails));

    const fixture = TestBed.createComponent(GameBggDetailsComponent);
    fixture.componentRef.setInput('objectId', 26997);
    fixture.detectChanges();

    expect(bggApiService.getThingDetails).toHaveBeenCalledWith(26997);

    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('.game-cover')).toBeTruthy();
    expect(compiled.querySelector('.meta-row')?.textContent).toContain('Twórcy:');
    expect(compiled.querySelector('.designer-link')?.textContent).toContain('Jason Matthews');
    expect(compiled.querySelector('.category-pill')?.textContent).toContain('Cold War');
    expect(compiled.querySelector('.mechanic-pill')?.textContent).toContain('Area Majority');
    expect(compiled.querySelector('.poll-panel')).toBeTruthy();
    expect(compiled.querySelector('.best-badge')?.textContent).toContain('Best with 2 players');
  });

  it('should display error banner and handle retry when fetch fails', () => {
    localStorage.setItem(BGG_API_TOKEN_STORAGE_KEY, 'test-token');

    const bggApiService = TestBed.inject(BggApiService);
    const getThingDetailsSpy = spyOn(bggApiService, 'getThingDetails').and.returnValue(
      throwError(() => new Error('Network error'))
    );

    const fixture = TestBed.createComponent(GameBggDetailsComponent);
    fixture.componentRef.setInput('objectId', 99999);
    fixture.detectChanges();

    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('.bgg-error-banner')).toBeTruthy();

    const retryBtn = compiled.querySelector('.retry-btn') as HTMLButtonElement;
    expect(retryBtn).toBeTruthy();

    retryBtn.click();
    expect(getThingDetailsSpy).toHaveBeenCalledTimes(2);
  });
});
