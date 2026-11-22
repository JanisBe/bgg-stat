import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { of } from 'rxjs';
import { GameCardListComponent } from './game-card-list.component';
import { DataPoint } from './models';
import { BGG_API_TOKEN_STORAGE_KEY } from './bgg-auth.service';
import { BggApiService } from './bgg-api.service';
import { BggThingDetails } from './bgg-xml/bgg-xml.models';

describe('GameCardListComponent', () => {
  beforeEach(async () => {
    localStorage.clear();
    await TestBed.configureTestingModule({
      imports: [GameCardListComponent],
      providers: [provideHttpClient()],
    }).compileComponents();
  });

  afterEach(() => {
    localStorage.clear();
  });

  it('should create game card list component', () => {
    const fixture = TestBed.createComponent(GameCardListComponent);
    expect(fixture.componentInstance).toBeTruthy();
  });

  it('should filter games by search query', () => {
    const fixture = TestBed.createComponent(GameCardListComponent);
    const component = fixture.componentInstance;

    const sampleGames: DataPoint[] = [
      { objectname: 'Brass: Birmingham', originalname: 'Brass: Birmingham', x: 3.9, y: 8.6 },
      { objectname: 'Catan', originalname: 'Catan', x: 2.3, y: 7.1 },
      { objectname: 'Terraforming Mars', originalname: 'Terraforming Mars', x: 3.2, y: 8.4 },
    ];

    fixture.componentRef.setInput('games', sampleGames);
    fixture.detectChanges();

    expect(component.sortedGames()).toHaveSize(3);

    component.onSearchChange('catan');
    expect(component.sortedGames()).toHaveSize(1);
    expect(component.sortedGames()[0].objectname).toBe('Catan');

    component.clearSearch();
    expect(component.sortedGames()).toHaveSize(3);
  });

  it('should sort games by rating and complexity', () => {
    const fixture = TestBed.createComponent(GameCardListComponent);
    const component = fixture.componentInstance;

    const sampleGames: DataPoint[] = [
      { objectname: 'Game A', average: 7.0, avgweight: 1.5, x: 1.5, y: 7.0 },
      { objectname: 'Game B', average: 8.5, avgweight: 3.0, x: 3.0, y: 8.5 },
      { objectname: 'Game C', average: 7.8, avgweight: 4.2, x: 4.2, y: 7.8 },
    ];

    fixture.componentRef.setInput('games', sampleGames);
    fixture.detectChanges();

    // Default sort is rating descending: Game B (8.5), Game C (7.8), Game A (7.0)
    expect(component.sortedGames()[0].objectname).toBe('Game B');
    expect(component.sortedGames()[1].objectname).toBe('Game C');
    expect(component.sortedGames()[2].objectname).toBe('Game A');

    // Sort by weight descending: Game C (4.2), Game B (3.0), Game A (1.5)
    component.onSortChange('weight');
    expect(component.sortedGames()[0].objectname).toBe('Game C');
    expect(component.sortedGames()[1].objectname).toBe('Game B');
    expect(component.sortedGames()[2].objectname).toBe('Game A');
  });

  it('should emit gameSelected when a card is clicked', () => {
    const fixture = TestBed.createComponent(GameCardListComponent);
    const component = fixture.componentInstance;

    const sampleGame: DataPoint = { objectname: 'Root', objectid: 237182, x: 3.8, y: 8.1 };
    let selected: DataPoint | undefined;
    component.gameSelected.subscribe((game) => {
      selected = game;
    });

    component.selectGame(sampleGame);
    expect(selected).toEqual(sampleGame);
  });

  it('should display Details button and show no-token banner when expanded without token', () => {
    const fixture = TestBed.createComponent(GameCardListComponent);
    const sampleGame: DataPoint = { objectname: 'Dune: Imperium', objectid: 316554, x: 3.05, y: 8.24 };

    fixture.componentRef.setInput('games', [sampleGame]);
    fixture.detectChanges();

    const detailsBtn = fixture.nativeElement.querySelector('.details-btn') as HTMLButtonElement;
    expect(detailsBtn).toBeTruthy();
    expect(detailsBtn.textContent).toContain('Szczegóły');

    // Click details button to expand
    detailsBtn.click();
    fixture.detectChanges();

    expect(detailsBtn.classList.contains('active')).toBeTrue();
    expect(fixture.nativeElement.querySelector('.bgg-no-token-banner')).toBeTruthy();

    // Click again to collapse
    detailsBtn.click();
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('.bgg-no-token-banner')).toBeNull();
  });

  it('should fetch and display BGG details when token is configured and Details is clicked', () => {
    localStorage.setItem(BGG_API_TOKEN_STORAGE_KEY, 'test-token');

    const fakeDetails: BggThingDetails = {
      id: 316554,
      type: 'boardgame',
      primaryName: 'Dune: Imperium',
      alternateNames: [],
      thumbnail: 'https://example.com/dune_thumb.jpg',
      image: 'https://example.com/dune_image.jpg',
      categories: [{ id: 1015, name: 'Sci-Fi' }],
      mechanics: [{ id: 2040, name: 'Worker Placement' }],
      families: [],
      designers: [{ id: 4217, name: 'Paul Dennen' }],
      artists: [],
      publishers: [],
      playerCountPoll: {
        totalVotes: 120,
        bestWith: 'Best with 3-4 players',
        results: [
          {
            numPlayers: '4',
            best: 90,
            recommended: 25,
            notRecommended: 5,
            totalVotes: 120,
            bestPercent: 75,
            recommendedPercent: 21,
            notRecommendedPercent: 4,
          },
        ],
      },
    };

    const bggApiService = TestBed.inject(BggApiService);
    spyOn(bggApiService, 'getThingDetails').and.returnValue(of(fakeDetails));

    const fixture = TestBed.createComponent(GameCardListComponent);
    const sampleGame: DataPoint = { objectname: 'Dune: Imperium', objectid: 316554, x: 3.05, y: 8.24 };

    fixture.componentRef.setInput('games', [sampleGame]);
    fixture.detectChanges();

    const detailsBtn = fixture.nativeElement.querySelector('.details-btn') as HTMLButtonElement;
    detailsBtn.click();
    fixture.detectChanges();

    expect(bggApiService.getThingDetails).toHaveBeenCalledWith(316554);

    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('.game-cover')).toBeTruthy();
    expect(compiled.querySelector('.designer-link')?.textContent).toContain('Paul Dennen');
    expect(compiled.querySelector('.category-pill')?.textContent).toContain('Sci-Fi');
    expect(compiled.querySelector('.mechanic-pill')?.textContent).toContain('Worker Placement');
    expect(compiled.querySelector('.poll-panel')).toBeTruthy();
    expect(compiled.querySelector('.best-badge')?.textContent).toContain('Best with 3-4 players');
  });
});

