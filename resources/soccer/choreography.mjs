/**
 * Player numbers: 0 GK, 1 D1, 2 D2, 3 M1, 4 M2, 5 ST. Defenders 1-5 use their shirt numbers.
 * Events: s0 is the moment pass 0 is struck, e0 the moment it arrives.
 * runs: [player, event, delay, speed m/s, ...points]
 * defence: overrides the normal goal-side marking between two moments. mark follows someone else, to covers a spot,
 *   shade moves the marking position (units) to show the ball carrier one way, delay is a slower reaction in seconds.
 * passes: hold is seconds on the ball (0 = first time); reach is the x the passer must carry to; speed is the strike in m/s;
 *   lead is the shortest flight in seconds, for a ball played into space.
 */
const WALK = 1.6, JOG = 3, RUN = 5, SPRINT = 7.4, DRIBBLE = 5;

export const choreography = {
    'goalkeeper-return-wide-combination': {
        passes: [
            { from: 0, to: 1, hold: 0.8, speed: 12 },
            { from: 1, to: 0, hold: 0.6, speed: 12 },
            { from: 0, to: 3, hold: 1, speed: 13 },
            { from: 3, to: 4, hold: 0, speed: 10 },
            { from: 4, to: 5, hold: 0.4, speed: 14 },
            { from: 5, to: 3, hold: 0.7, speed: 11, lead: 1.4 },
            { from: 3, to: 'goal', hold: 0.5, reach: 82, speed: 21, target: [101, 38] },
        ],
        runs: [
            [3, 'e1', 0, RUN, [32, 25]], [3, 's3', 0.1, SPRINT, [44, 31], [57, 34], [70, 31], [78, 32]],
            [3, 'e5', 0, 5.5, [92, 32]], [3, 's6', 0.2, JOG, [90, 32]],
            [4, 'e1', 0.1, RUN, [35, 40]], [4, 's4', 0.1, SPRINT, [43, 26], [57, 10], [74, 10], [85, 14]],
            [5, 'e1', 0.3, JOG, [61, 23], [55, 22]], [5, 's5', 0.3, RUN, [66, 23], [80, 24]],
            [1, 's2', 0, JOG, [32, 14]], [2, 's2', 0, JOG, [33, 50]], [0, 's2', 0.5, WALK, [11, 32]],
        ],
        defence: [
            { defender: 2, from: ['s3'], until: ['s3', 0.9], mark: 4, speed: 3 },
            { defender: 5, from: ['s3', 0.2], until: ['s4', 0.4], shade: [0, 2] },
            { defender: 4, from: ['s4', 0.5], until: ['s5', 0.5], shade: [0, -3] },
        ],
        stages: [['start'], ['s1'], ['e1'], ['s2'], ['s3'], ['e3'], ['s4'], ['e4'], ['s5'], ['e5'], ['s6'], ['e6']],
        phases: [['start'], ['e1'], ['s4'], ['s5']],
        trails: [[3, ['e1'], ['e2']], [4, ['e1'], ['e3']], [5, ['e1'], ['e4']], [3, ['s3'], ['e5']], [4, ['s4'], ['e5']]],
    },
    'defender-pocket-bounce-striker-channel': {
        passes: [
            { from: 0, to: 2, hold: 0.8, speed: 12 },
            { from: 2, to: 4, hold: 1, speed: 11 },
            { from: 4, to: 3, hold: 0, speed: 12 },
            { from: 3, to: 5, hold: 0.5, speed: 13 },
            { from: 5, to: 'goal', hold: 0.5, reach: 84, speed: 21, target: [101, 26] },
        ],
        runs: [
            [2, 's0', 0.1, JOG, [22, 52]], [2, 'e0', 0, JOG, [25, 50]], [2, 's1', 0.3, JOG, [34, 46]],
            [4, 'e0', 0, RUN, [35, 41]], [4, 's2', 0.1, SPRINT, [52, 31], [71, 21], [84, 21]],
            [3, 'e0', 0, JOG, [41, 26]], [3, 'e2', 0, JOG, [46, 27]], [3, 's3', 0.3, RUN, [62, 34]],
            [5, 's1', 0, JOG, [66, 35]], [5, 's2', 0.3, SPRINT, [68, 41], [78, 46], [84, 44]],
            [5, 'e3', 0, 5.5, [92, 40]], [5, 's4', 0.2, JOG, [89, 41]],
            [1, 's0', 0.4, JOG, [28, 21]], [1, 'e3', 0, JOG, [38, 20]], [0, 's0', 0.3, WALK, [12, 35]],
        ],
        defence: [
            { defender: 3, from: ['e0', -0.3], until: ['s1', 0.5], shade: [-1, 4] },
            { defender: 4, from: ['s1', 0.3], until: ['s2', 0.3], shade: [-4, -2] },
            { defender: 4, from: ['s2', 0.3], until: ['s3', 0.6], to: [70, 27], speed: 4 },
            { defender: 2, from: ['s2', 0.2], until: ['s3', 0.5], shade: [0, -4] },
            { defender: 5, from: ['s2'], until: ['s2', 0.6], mark: 3, speed: 4 },
        ],
        stages: [['start'], ['s0'], ['s1'], ['s2'], ['s3'], ['e3'], ['s4']],
        phases: [['start'], ['s1'], ['s2'], ['s3']],
        trails: [[4, ['e0'], ['e1']], [4, ['s2'], ['s4']], [5, ['s1'], ['e3']]],
        scan: [['e2'], ['s3']],
    },
    'goalkeeper-overload-pivot-third-man': {
        passes: [
            { from: 0, to: 2, hold: 0.7, speed: 12 },
            { from: 2, to: 0, hold: 0.5, speed: 11 },
            { from: 0, to: 5, hold: 0.8, reach: 28, speed: 15 },
            { from: 5, to: 4, hold: 0, speed: 11 },
            { from: 4, to: 3, hold: 0.5, speed: 12 },
            { from: 3, to: 'goal', hold: 0.4, reach: 85, speed: 21, target: [101, 38] },
        ],
        runs: [
            [2, 's0', 0.1, JOG, [22, 52]], [2, 's1', 0.5, JOG, [32, 46]],
            [0, 's0', 0.2, RUN, [17, 34]], [0, 'e1', 0, 4.5, [36, 33]], [0, 's2', 0.2, RUN, [10, 32]],
            [1, 's0', 0.3, JOG, [21, 11]], [1, 's2', 0.3, JOG, [33, 20]],
            [3, 's0', 0.3, JOG, [51, 12]], [3, 's3', 0, SPRINT, [65, 17], [81, 24], [86, 26]],
            [3, 'e4', 0, 5.5, [92, 28]], [3, 's5', 0.2, JOG, [90, 28]],
            [4, 's1', 0, WALK, [49, 46]], [4, 's3', 0, JOG, [55, 43]], [4, 's4', 0.2, RUN, [72, 39]],
            [5, 'e1', 0.4, JOG, [61, 30]], [5, 's3', 0.2, SPRINT, [70, 39], [82, 44]],
        ],
        defence: [{ defender: 5, from: ['e1', 0.4], until: ['s2', 0.4], mark: 0, speed: 5.5, gap: 2.5 }],
        stages: [['start'], ['s0'], ['e1'], ['s2'], ['s3'], ['s4'], ['s5']],
        phases: [['start'], ['e1'], ['s3'], ['s4']],
        trails: [[0, ['e1'], ['s2']], [3, ['s3'], ['e4']], [5, ['s3'], ['e4']]],
        scan: [['e3'], ['s4']],
    },
    'overload-switch-weakside-isolation': {
        passes: [
            { from: 0, to: 2, hold: 0.7, speed: 12 },
            { from: 2, to: 4, hold: 0.6, speed: 10 },
            { from: 4, to: 2, hold: 0, speed: 9 },
            { from: 2, to: 1, hold: 0.6, speed: 15 },
            { from: 1, to: 3, hold: 0.8, reach: 38, speed: 14 },
            { from: 3, to: 5, hold: 0.6, reach: 84, speed: 14 },
            { from: 5, to: 'goal', hold: 0, speed: 18, target: [101, 36] },
        ],
        runs: [
            [2, 's0', 0.1, JOG, [23, 52]], [2, 's1', 0.1, RUN, [30, 47]], [2, 's3', 0.3, JOG, [40, 39]],
            [4, 's0', 0.1, RUN, [38, 53]], [4, 's2', 0.3, RUN, [70, 42]],
            [1, 's2', 0, WALK, [28, 13]], [1, 'e3', 0, DRIBBLE, [46, 13]], [1, 's4', 0.2, JOG, [50, 18]],
            [3, 's0', 0.3, JOG, [50, 16]], [3, 'e3', 0.3, SPRINT, [62, 9], [79, 11], [86, 14]],
            [3, 'e4', 0, 6, [92, 16]], [3, 's5', 0.2, JOG, [88, 19]],
            [5, 's0', 0.3, JOG, [70, 38]], [5, 's4', 0.3, 6.5, [78, 36], [86, 35]],
            [0, 's0', 0.2, WALK, [12, 35]], [0, 's3', 0.2, JOG, [12, 29]],
        ],
        defence: [
            { defender: 3, from: ['e0', -0.3], until: ['s3', 0.3], shade: [0, -5] },
            { defender: 1, from: ['s0', 0.5], until: ['s3', 0.4], shade: [3, 6] },
            { defender: 2, from: ['s0', 0.5], until: ['s4', 0.2], shade: [0, 9] },
            { defender: 4, from: ['e4', 0.2], until: ['e6'], to: [92, 27], speed: 5 },
        ],
        stages: [['start'], ['s1'], ['e2'], ['s3'], ['s4'], ['s5'], ['s6']],
        phases: [['start'], ['s3'], ['s4'], ['s5']],
        trails: [[1, ['e3'], ['s4']], [3, ['e3'], ['e4']], [5, ['s4'], ['e5']]],
        scan: [['e2'], ['s3']],
    },
    'wide-overlap-cutback-late-runner': {
        passes: [
            { from: 0, to: 1, hold: 0.7, speed: 12 },
            { from: 1, to: 3, hold: 0.6, speed: 11 },
            { from: 3, to: 5, hold: 0.7, speed: 12 },
            { from: 5, to: 1, hold: 0.5, speed: 12 },
            { from: 1, to: 4, hold: 0.4, reach: 84, speed: 14 },
            { from: 4, to: 'goal', hold: 0, speed: 19, target: [101, 38.2] },
        ],
        runs: [
            [1, 's0', 0.1, WALK, [23, 14]], [1, 's1', 0.1, SPRINT, [27, 8], [36, 6], [49, 6], [70, 7], [82, 10]],
            [1, 'e3', 0, 6, [92, 12]], [1, 's4', 0.2, JOG, [88, 15]],
            [2, 's0', 0.3, JOG, [28, 42]], [2, 's1', 0.3, JOG, [36, 35]],
            [3, 's0', 0.2, JOG, [40, 23]], [3, 's2', 0.3, RUN, [62, 24]],
            [5, 's0', 0.4, JOG, [66, 28]], [5, 's1', 0.2, RUN, [58, 22]], [5, 's3', 0.3, SPRINT, [80, 23], [86, 24]],
            [4, 's0', 0.4, WALK, [51, 43]], [4, 's3', 0.2, 4.5, [66, 42]], [4, 'e3', 0.3, SPRINT, [84, 39], [90, 37]],
            [0, 's0', 0.2, WALK, [13, 30]],
        ],
        defence: [
            { defender: 1, from: ['e0', -0.5], until: ['s1', 0.4], shade: [0, -4] },
            { defender: 2, from: ['e1', -0.6], until: ['s2', 0.5], shade: [0, 5] },
            { defender: 5, from: ['e3'], until: ['s4', 0.3], shade: [0, -10] },
        ],
        stages: [['start'], ['s1'], ['s2'], ['s3'], ['s4'], ['s5']],
        phases: [['start'], ['s1'], ['s3'], ['s4']],
        trails: [[1, ['s1'], ['e3']], [2, ['s1'], ['e3']], [4, ['e3'], ['e4']]],
        scan: [['s4', -0.6], ['s4']],
    },
    'vertical-target-weakside-pinch': {
        passes: [
            { from: 0, to: 2, hold: 0.7, speed: 12 },
            { from: 2, to: 1, hold: 0.6, speed: 14 },
            { from: 1, to: 5, hold: 0.8, speed: 15 },
            { from: 5, to: 4, hold: 0, speed: 8 },
            { from: 4, to: 'goal', hold: 0.6, reach: 84, speed: 21, target: [101, 26] },
        ],
        runs: [
            [2, 's0', 0.1, JOG, [23, 51]], [2, 's1', 0.3, JOG, [34, 45]],
            [1, 's1', 0, WALK, [25, 17]], [1, 'e1', 0, WALK, [28, 19]], [1, 's2', 0.3, JOG, [39, 23]],
            [3, 's1', 0.2, RUN, [35, 11]], [3, 's3', 0.2, JOG, [70, 18]],
            [4, 's1', 0, WALK, [50, 41]], [4, 's2', -0, RUN, [56, 37], [66, 35], [72, 34]], [4, 'e3', 0, 6.5, [92, 34]], [4, 's4', 0.2, JOG, [90, 34]],
            [5, 'e1', 0.2, JOG, [60, 28]], [5, 's3', 0.2, SPRINT, [70, 23], [82, 22]],
            [0, 's0', 0.2, WALK, [12, 34]],
        ],
        defence: [
            { defender: 1, from: ['s0'], until: ['e1'], gap: 4 },
            { defender: 1, from: ['e1'], until: ['s2', 0.4], shade: [0, -5] },
        ],
        stages: [['start'], ['s1'], ['s2'], ['s3'], ['e3'], ['s4']],
        phases: [['start'], ['s2'], ['s3'], ['s4']],
        trails: [[3, ['s1'], ['s2']], [4, ['s2'], ['s4']], [5, ['e1'], ['e2']]],
        scan: [['s2', -0.6], ['s2']],
    },
};
