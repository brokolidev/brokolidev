/**
 * Player numbers: 0 GK, 1 D1, 2 D2, 3 M1, 4 M2, 5 ST. The attack plays to the right.
 * Events: s0 is the moment pass 0 is struck, e0 the moment it arrives.
 * runs: [player, event, delay, speed m/s, ...points]
 * passes: hold is seconds on the ball (0 = first time); reach is the x the passer must carry to; speed is the strike in m/s;
 *   lead is the shortest flight in seconds, for a ball played into space.
 * Defenders are not choreographed. They react on their own (see simulate.mjs), so a play has to beat them.
 */
const WALK = 1.6, JOG = 3, RUN = 5, SPRINT = 7.4;

export const choreography = {
    'goalkeeper-return-wide-combination': {
        passes: [
            { from: 0, to: 1, hold: 0.2, speed: 12.5, lead: 0.4 },
            { from: 1, to: 0, hold: 0.5, speed: 15.5, lead: 1.8 },
            { from: 0, to: 3, hold: 0.4, speed: 11, lead: 0.5 },
            { from: 3, to: 4, hold: 0, speed: 9.5, lead: 0.5 },
            { from: 4, to: 5, hold: 0.2, speed: 15.5, lead: 0.6 },
            { from: 5, to: 3, hold: 0.2, speed: 15.5, lead: 0.8 },
            { from: 3, to: 'goal', hold: 0.2, reach: 82, speed: 21, target: [101, 37.5] },
        ],
        runs: [
            [0, 's2', 0.6, WALK, [11, 32]], [0, 'e5', 0, JOG, [20, 31]],
            [1, 's2', 0.7, SPRINT, [67.5, 5.5]], [1, 'e5', 0.6, SPRINT, [18.5, 11.5]],
            [2, 's2', 0, JOG, [31, 50]], [2, 'e5', 0, JOG, [44, 40]],
            [3, 'e1', 0.3, RUN, [27.5, 56.5]], [3, 's3', 0, SPRINT, [39, 32], [72.5, 29.5], [78.5, 30], [85, 5]], [3, 'e5', 0, SPRINT, [94, 50]], [3, 's6', 2, RUN, [95, 33]],
            [4, 'e1', 0.4, SPRINT, [41, 47.5]], [4, 's4', 0.6, SPRINT, [54, 27.5], [41, 12], [72, 18.5], [81.5, 21.5]],
            [5, 'e1', 0, JOG, [74, 11], [50, 20.5]], [5, 's5', 0.8, JOG, [40.5, 35], [88.5, 41]],
        ],
        stages: [['start'], ['s1'], ['e1'], ['s2'], ['s3'], ['e3'], ['s4'], ['e4'], ['s5'], ['e5'], ['s6'], ['e6']],
        phases: [['start'], ['e1'], ['s4'], ['s5']],
        trails: [[3, ['e1'], ['e2']], [4, ['e1'], ['e3']], [5, ['e1'], ['e4']], [3, ['s3'], ['e5']], [4, ['s4'], ['e5']]],
    },
    'defender-pocket-bounce-striker-channel': {
        passes: [
            { from: 0, to: 2, hold: 1.6, speed: 13, lead: 0.4 },
            { from: 2, to: 4, hold: 1.1, speed: 13, lead: 0.6 },
            { from: 4, to: 3, hold: 0, speed: 9, lead: 0.4 },
            { from: 3, to: 4, hold: 0.7, speed: 16, lead: 0.9 },
            { from: 4, to: 5, hold: 1.6, speed: 9, lead: 0.5 },
            { from: 5, to: 'goal', hold: 1, speed: 22, target: [101, 26] },
        ],
        runs: [
            [0, 's0', 0.4, WALK, [12, 34]],
            [1, 's0', 0.3, SPRINT, [32.5, 5]], [1, 's3', 2.2, JOG, [30, 20]],
            [2, 's0', 0, SPRINT, [17, 52]], [2, 's1', 0.3, JOG, [35, 56], [54.5, 41]],
            [3, 'e0', 1.1, SPRINT, [37.5, 17]], [3, 's3', 1.5, SPRINT, [69, 39.5], [80, 26]],
            [4, 's0', 0.9, SPRINT, [31.5, 33.5]], [4, 's2', 0, SPRINT, [52, 35.5], [67.5, 40], [64, 56]],
            [5, 'e0', 2.4, WALK, [67.5, 27.5]], [5, 's3', 2.3, SPRINT, [89.5, 30], [70, 41]], [5, 's4', 0.7, SPRINT, [89, 23]],
        ],
        stages: [['start'], ['s0'], ['s1'], ['s2'], ['s3'], ['e3'], ['s4'], ['s5']],
        phases: [['start'], ['s1'], ['s2'], ['s4']],
        trails: [[4, ['e0'], ['e1']], [4, ['s2'], ['e3']], [5, ['s3'], ['e4']]],
        scan: [['e3'], ['s4']],
    },
    'goalkeeper-overload-pivot-third-man': {
        passes: [
            { from: 0, to: 2, hold: 1.6, speed: 14.5, lead: 0.7 },
            { from: 2, to: 0, hold: 0.4, speed: 10, lead: 1.8 },
            { from: 0, to: 5, hold: 1.6, reach: 23, speed: 15.5, lead: 0.8 },
            { from: 5, to: 1, hold: 0, speed: 15, lead: 0.4 },
            { from: 1, to: 3, hold: 0.2, reach: 62, speed: 13.5, lead: 1.4 },
            { from: 3, to: 'goal', hold: 0.8, reach: 73, speed: 21, target: [101, 26.5] },
        ],
        runs: [
            [0, 's0', 0.4, JOG, [11, 35]], [0, 'e1', 1, RUN, [31, 13.5], [33, 36]], [0, 's2', 2, JOG, [17.5, 34.5]],
            [1, 's0', 1.8, JOG, [32, 12]], [1, 'e1', 3.4, SPRINT, [30, 11], [55, 12]], [1, 's3', 0, SPRINT, [44.5, 14], [68.5, 38.5]], [1, 's4', 2, RUN, [82, 9]],
            [2, 's0', 1, SPRINT, [18, 51.5]], [2, 's2', 1.8, RUN, [56.5, 10]],
            [3, 's0', 0.5, SPRINT, [67.5, 18]], [3, 's4', 0, RUN, [95, 31.5], [79, 22.5]],
            [4, 's0', 1.6, RUN, [48, 50]], [4, 's4', 3.4, RUN, [39.5, 41.5]],
            [5, 'e1', 0, JOG, [64.5, 29.5]], [5, 's3', 0, JOG, [78.5, 47.5], [95, 58]],
        ],
        stages: [['start'], ['s0'], ['e1'], ['s2'], ['s3'], ['s4'], ['s5']],
        phases: [['start'], ['e1'], ['s3'], ['s4']],
        trails: [[0, ['e1'], ['s2']], [1, ['e1', 1], ['e3']], [3, ['s4'], ['s5']], [5, ['s3'], ['e4']]],
        scan: [['e3'], ['s4']],
    },
    'overload-switch-weakside-isolation': {
        passes: [
            { from: 0, to: 2, hold: 1, speed: 14, lead: 0.7 },
            { from: 2, to: 0, hold: 0.4, speed: 12 },
            { from: 0, to: 1, hold: 0.7, speed: 13.5, lead: 1.2 },
            { from: 1, to: 3, hold: 0.6, speed: 14.5, lead: 1 },
            { from: 3, to: 5, hold: 0.2, speed: 13, lead: 0.5 },
            { from: 5, to: 3, hold: 0, speed: 16, lead: 1.3 },
            { from: 3, to: 4, hold: 0.2, reach: 76, speed: 16, lead: 1.7 },
            { from: 4, to: 'goal', hold: 0, speed: 20, target: [101, 34] },
        ],
        runs: [
            [0, 's0', 0, WALK, [13.5, 35.5]],
            [1, 's0', 0.2, JOG, [33, 27]], [1, 's1', 0, SPRINT, [16, 4]], [1, 's3', 0.3, SPRINT, [31.5, 20]],
            [2, 's0', 0.2, JOG, [6, 49]], [2, 's2', 0, JOG, [38.5, 32.5]],
            [3, 's0', 0, JOG, [52.5, 16.5]], [3, 's2', 0.4, SPRINT, [50, 9]], [3, 's4', 0.3, SPRINT, [54.5, 7.5], [94, 8.5]],
            [4, 's0', 0, RUN, [48, 50.5]], [4, 's3', 1.3, JOG, [56.5, 51]], [4, 's4', 0, SPRINT, [62.5, 52], [80, 47]], [4, 'e5', 1.1, SPRINT, [94.5, 40.5]],
            [5, 's0', 0.3, SPRINT, [80, 32.5]], [5, 's3', 1, SPRINT, [56.5, 41.5]], [5, 's5', 0.6, RUN, [61, 17]],
        ],
        stages: [['start'], ['s1'], ['s2'], ['s3'], ['s4'], ['s5'], ['s6'], ['s7']],
        phases: [['start'], ['s2'], ['s4'], ['s6']],
        trails: [[1, ['s1'], ['e2']], [5, ['s3'], ['e4']], [3, ['s4'], ['e5']], [4, ['s4'], ['e6']]],
        scan: [['e1'], ['s2']],
    },
    'wide-overlap-cutback-late-runner': {
        passes: [
            { from: 0, to: 1, hold: 1.1, speed: 16, lead: 0.6 },
            { from: 1, to: 3, hold: 0.7, speed: 13.5, lead: 1.6 },
            { from: 3, to: 1, hold: 0.4, speed: 14.5, lead: 1.3 },
            { from: 1, to: 4, hold: 1.6, reach: 75, speed: 11.5, lead: 1.8 },
            { from: 4, to: 'goal', hold: 0, speed: 19, target: [101, 34.5] },
        ],
        runs: [
            [0, 's0', 0.4, WALK, [12, 30]],
            [1, 'start', 1.1, SPRINT, [21, 5]], [1, 's1', 0.1, SPRINT, [27.5, 5], [35.5, 6], [88.5, 8], [77.5, 28.5]], [1, 's3', 0.3, SPRINT, [90, 9.5]],
            [2, 's0', 0.5, JOG, [27, 44]], [2, 's1', 0.3, JOG, [36, 36]],
            [3, 's0', 0.1, SPRINT, [11, 23.5]], [3, 's2', 0.8, RUN, [40, 27]],
            [4, 's0', 0, WALK, [95, 31.5]], [4, 's2', 1, JOG, [63, 48.5]], [4, 'e2', 0.7, SPRINT, [85.5, 39], [94, 33]],
            [5, 's0', 1.1, JOG, [88.5, 21.5]], [5, 'e2', 2.1, RUN, [64.5, 12], [75, 11.5]],
        ],
        stages: [['start'], ['s1'], ['s2'], ['e2'], ['s3'], ['s4']],
        phases: [['start'], ['s1'], ['s2'], ['s3']],
        trails: [[1, ['s1'], ['e2']], [2, ['s1'], ['e2']], [4, ['e2'], ['e3']]],
        scan: [['s3', -0.6], ['s3']],
    },
    'vertical-target-weakside-pinch': {
        passes: [
            { from: 0, to: 2, hold: 0.2, speed: 14.5, lead: 0.7 },
            { from: 2, to: 0, hold: 0.4, speed: 15, lead: 0.9 },
            { from: 0, to: 1, hold: 0.3, speed: 13.5, lead: 1.1 },
            { from: 1, to: 5, hold: 0.7, speed: 14.5, lead: 0.4 },
            { from: 5, to: 4, hold: 0, speed: 9, lead: 1.8 },
            { from: 4, to: 'goal', hold: 1.2, reach: 80, speed: 21, target: [101, 26] },
        ],
        runs: [
            [0, 's0', 0.4, WALK, [12, 30]],
            [1, 's1', 0.3, RUN, [20.5, 7]], [1, 'e2', 0.3, SPRINT, [37.5, 48]], [1, 's3', 0.3, RUN, [21.5, 7.5]],
            [2, 's0', 0.3, JOG, [27, 57.5]], [2, 's2', 0.3, RUN, [35.5, 48]],
            [3, 's2', 0, SPRINT, [47, 10]], [3, 's4', 1.1, JOG, [73.5, 18.5]],
            [4, 's1', 0, JOG, [35.5, 48]], [4, 's3', 0, SPRINT, [57.5, 52], [79, 33.5], [91, 44.5]], [4, 'e4', 0.8, SPRINT, [92, 38]], [4, 's5', 2.3, RUN, [90.5, 31.5]],
            [5, 's2', 1.6, SPRINT, [28.5, 42]], [5, 's4', 2.8, SPRINT, [54, 8.5], [39, 5]],
        ],
        stages: [['start'], ['s1'], ['s2'], ['s3'], ['s4'], ['e4'], ['s5']],
        phases: [['start'], ['s2'], ['s4'], ['s5']],
        trails: [[3, ['s2'], ['s3']], [4, ['s3'], ['s5']], [5, ['s2'], ['e3']]],
        scan: [['s3', -0.6], ['s3']],
    },
};
