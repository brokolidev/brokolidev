@extends('layouts.app')

@section('title', 'Soccer Tactics | Animated Playbook - brokolidev')
@section('meta_description', 'An animated soccer playbook. Explore small-sided build-up patterns, player movements, passing sequences, and coaching cues.')
@section('canonical_url', request()->is('soccer/playbook') ? 'https://brokolidev.com/soccer/playbook' : 'https://brokolidev.com/soccer')
@section('meta_robots', request()->is('soccer/playbook') ? 'noindex, follow' : 'index, follow, max-image-preview:large')
@section('og_title', 'Soccer Tactics - Animated Playbook')
@section('og_description', 'Watch the movement. Understand the timing. Explore an expanding collection of soccer tactics.')
@section('og_image', 'https://brokolidev.com/soccer/social-preview-v1.png')
@section('og_image_alt', 'Soccer tactics playbook with a 2-2-1 formation on a green pitch')
@section('content_container_class', 'max-w-full')

@section('json_ld')
<script type="application/ld+json">{"@@context":"https://schema.org","@type":"CollectionPage","name":"Soccer Tactics","url":"https://brokolidev.com/soccer","description":"Animated soccer patterns and coaching cues."}</script>
@endsection

@section('contents')
@php
    $catalog = json_decode(file_get_contents(public_path('soccer/tactics.json')), true, 512, JSON_THROW_ON_ERROR);
    $version = substr(md5(implode('', array_map(fn ($file) => md5_file(public_path("soccer/$file")), ['engine.js', 'library.js', 'library.css']))), 0, 8);
@endphp
<link rel="stylesheet" href="{{ asset('soccer/library.css') }}?v={{ $version }}">
<div id="soccer-library" class="fb-shell" data-share-path="/soccer/playbook">
    <header class="fb-heading">
        <div><p class="fb-eyebrow">THE PLAYBOOK</p><h1>Soccer tactics</h1><p class="fb-subtitle">Watch the movement. Understand the timing.</p></div>
        <span class="fb-badge">{{ count($catalog['tactics']) }} {{ count($catalog['tactics']) === 1 ? 'pattern' : 'patterns' }}</span>
    </header>
    <div class="fb-layout">
        <aside class="fb-library" aria-label="Tactic library">
            <div class="fb-section-label">
                <h2><button type="button" class="fb-collapse" aria-expanded="true" aria-controls="tactic-library-body" data-library-toggle>
                    <span>Library</span>
                    <span class="fb-collapse-meta"><span data-count>{{ count($catalog['tactics']) }}</span><svg class="fb-collapse-chevron" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><path fill-rule="evenodd" d="M5.22 8.22a.75.75 0 0 1 1.06 0L10 11.94l3.72-3.72a.75.75 0 1 1 1.06 1.06l-4.25 4.25a.75.75 0 0 1-1.06 0L5.22 9.28a.75.75 0 0 1 0-1.06Z" clip-rule="evenodd"/></svg></span>
                </button></h2>
            </div>
            <div id="tactic-library-body" class="fb-library-body" data-library-body>
            <label class="fb-label" for="tactic-search">Search patterns</label>
            <input id="tactic-search" class="fb-input" type="search" placeholder="Search tactics or tags…" autocomplete="off">
            <label class="fb-label" for="tactic-category">Category</label>
            <select id="tactic-category" class="fb-select"><option value="">All categories</option></select>
            <div class="fb-list" data-list>
                @foreach($catalog['tactics'] as $tactic)
                    @php
                        $status = $tactic['status'] ?? 'completed';
                        $statusLabel = $status === 'completed' ? 'Completed' : 'In development';
                    @endphp
                    <a class="fb-tactic" href="#{{ $tactic['id'] }}" data-id="{{ $tactic['id'] }}">
                        <div class="fb-thumbnail"><canvas data-preview="{{ $tactic['id'] }}" aria-hidden="true"></canvas><span>{{ $tactic['formation'] }}</span></div>
                        <div class="fb-card-body">
                            <span class="fb-card-title">{{ $tactic['title'] }}</span>
                            <div class="fb-card-footer">
                                <span class="fb-card-meta">{{ $tactic['format'] }} · {{ $tactic['category'] }}</span>
                                <span class="fb-status" data-status="{{ $status }}"><i class="fb-status-dot" aria-hidden="true"></i>{{ $statusLabel }}</span>
                            </div>
                        </div>
                    </a>
                @endforeach
            </div>
            <p class="fb-empty" data-empty hidden>No matching patterns. Try another search or category.</p>
            <p class="fb-library-note">A growing collection of patterns to take onto the pitch.</p>
            </div>
        </aside>
        <section class="fb-detail" aria-labelledby="tactic-title">
            <div class="fb-detail-heading"><div class="fb-tags" data-tags></div><button class="fb-button fb-quiet" type="button" data-share>Copy link</button></div>
            <h2 id="tactic-title">{{ $catalog['tactics'][0]['title'] }}</h2>
            <p class="fb-subtitle" data-summary>{{ $catalog['tactics'][0]['summary'] }}</p>
            <div class="fb-player">
                <div class="fb-toolbar">
                    <div class="fb-controls"><button class="fb-button fb-primary" type="button" data-play>Play</button><button class="fb-button" type="button" data-restart>Restart</button><label class="fb-inline-label">Speed <select class="fb-select" data-speed><option value="0.5">0.5×</option><option value="1" selected>1×</option><option value="1.5">1.5×</option></select></label></div>
                    <label class="fb-toggle"><input type="checkbox" data-lanes checked> Movement & marking</label>
                </div>
                <div class="fb-pitch-wrap"><div class="fb-pitch-heading"><span data-shape>2-2-1 SHAPE</span><span>ATTACKING RIGHT</span></div><canvas data-pitch role="img" aria-label="Animated soccer tactic, with blue teammates, red opponents, and a soccer ball following the passing sequence.">Use the sequence and coaching cues below for a text description of this tactic.</canvas></div>
                <div class="fb-playback"><label class="fb-sr-only" for="tactic-time">Animation position</label><input id="tactic-time" type="range" min="0" max="{{ $catalog['tactics'][0]['duration'] }}" step="0.01" value="0"><output data-clock for="tactic-time">0.0 / {{ number_format($catalog['tactics'][0]['duration'], 1) }} s</output></div>
                <div class="fb-legend"><span><i class="fb-dot fb-blue"></i> Our team</span><span><i class="fb-dot fb-red"></i> Opponents</span><span><i class="fb-pass-line"></i> Pass</span><span><i class="fb-run-line"></i> Movement</span><span><i class="fb-mark-line"></i> Marking</span></div>
            </div>
            <p class="fb-library-note">1× is real time on a 55 × 35 m pitch. Players accelerate, brake and react at amateur match speeds, and passes slow down as they roll.</p>
            <div class="fb-phases" data-phases aria-label="Jump to a phase"></div>
            <div class="fb-scene" aria-live="polite" aria-atomic="true"><strong data-scene-title></strong><p data-scene-description></p></div>
            <div class="fb-notes">
                <section><h3>The idea</h3><p data-overview></p><p class="fb-disclaimer" data-note></p></section>
                <section><h3>Coaching cues</h3><div data-cues></div></section>
            </div>
            <details class="fb-sequence"><summary>Full passing sequence</summary><ol data-sequence></ol></details>
            <p class="fb-sr-only" data-feedback role="status"></p>
        </section>
    </div>
    <noscript><p>Enable JavaScript to play the animation, browse phases, and read the coaching cues.</p></noscript>
</div>
<script id="soccer-catalog" type="application/json">{!! json_encode($catalog, JSON_HEX_TAG | JSON_HEX_AMP | JSON_HEX_APOS | JSON_HEX_QUOT | JSON_UNESCAPED_SLASHES) !!}</script>
<script type="module" src="{{ asset('soccer/library.js') }}?v={{ $version }}"></script>
@endsection
