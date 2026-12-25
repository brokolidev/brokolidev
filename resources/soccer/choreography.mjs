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
            { from: 0, to: 1, hold: 0.8, speed: 12 },
            { from: 1, to: 0, hold: 0.2, speed: 12 },
            { from: 0, to: 3, hold: 1.1, speed: 13, lead: 0.5 },
            { from: 3, to: 4, hold: 0, speed: 13, lead: 0.7 },
            { from: 4, to: 5, hold: 0.4, speed: 13, lead: 1.1 },
            { from: 5, to: 3, hold: 0.7, speed: 11, lead: 1.5 },
            { from: 3, to: 'goal', hold: 0.5, reach: 78, speed: 21, target: [101, 38] },
        ],
        runs: [
            [3, 'e1', 0.3, RUN, [32, 25]], [3, 's3', 0, SPRINT, [44, 31], [57, 34], [70, 31], [79, 32]], [3, 'e5', 0, 5.5, [93, 33.5]], [3, 's6', 0.6, JOG, [89, 32]],
            [4, 'e1', 0, RUN, [38.5, 38]], [4, 's4', 0.3, SPRINT, [43, 26], [55, 9.5], [74, 10], [85.5, 15]],
            [5, 'e1', 0.3, JOG, [59.5, 22.5], [52, 19.5]], [5, 's5', 0.3, RUN, [65, 24], [80, 24]],
            [1, 's2', 0.2, JOG, [32.5, 12.5]], [1, 'e5', 0, JOG, [44, 20]],
            [2, 's2', 0, JOG, [33, 50]], [2, 'e5', 0, JOG, [45.5, 40]],
            [0, 's2', 0.6, WALK, [11, 32]], [0, 'e5', 0, JOG, [20, 30.5]],
        ],
        stages: [['start'], ['s1'], ['e1'], ['s2'], ['s3'], ['e3'], ['s4'], ['e4'], ['s5'], ['e5'], ['s6'], ['e6']],
        phases: [['start'], ['e1'], ['s4'], ['s5']],
        trails: [[3, ['e1'], ['e2']], [4, ['e1'], ['e3']], [5, ['e1'], ['e4']], [3, ['s3'], ['e5']], [4, ['s4'], ['e5']]],
    },
    'defender-pocket-bounce-striker-channel': {
        passes: [
            { from: 0, to: 2, hold: 0.8, speed: 12 },
            { from: 2, to: 4, hold: 1.1, speed: 10 },
            { from: 4, to: 3, hold: 0, speed: 11 },
            { from: 3, to: 4, hold: 0.4, speed: 13, lead: 1.2 },
            { from: 4, to: 5, hold: 1.1, speed: 15 },
            { from: 5, to: 'goal', hold: 0.3, speed: 22, target: [101, 37.8] },
        ],
        runs: [
            [2, 's0', 0.1, JOG, [21.5, 50]], [2, 's1', 0.3, JOG, [29.5, 49], [40, 44]],
            [4, 's0', 0.7, RUN, [30, 34]], [4, 's2', 0.1, SPRINT, [46, 40], [64, 36], [76, 36.5]],
            [3, 'e0', 0, JOG, [40, 24]], [3, 's3', 0.3, RUN, [64, 25], [76, 22]],
            [5, 'e0', 0, WALK, [68, 28]], [5, 's3', 0.4, RUN, [69, 38], [73, 43]], [5, 's4', 0, SPRINT, [88, 35.5]],
            [1, 's0', 0.4, JOG, [26, 20]], [1, 's3', 0, JOG, [42, 22]],
            [0, 's0', 0.3, WALK, [12, 35]],
        ],
        stages: [['start'], ['s0'], ['s1'], ['s2'], ['s3'], ['e3'], ['s4'], ['s5']],
        phases: [['start'], ['s1'], ['s2'], ['s4']],
        trails: [[4, ['e0'], ['e1']], [4, ['s2'], ['e3']], [5, ['s3'], ['e4']]],
        scan: [['e3'], ['s4']],
    },
    'goalkeeper-overload-pivot-third-man': {
        passes: [
            { from: 0, to: 2, hold: 0.7, speed: 12 },
            { from: 2, to: 0, hold: 0.5, speed: 11 },
            { from: 0, to: 5, hold: 0.8, reach: 22, speed: 15 },
            { from: 5, to: 1, hold: 0, speed: 11 },
            { from: 1, to: 3, hold: 0.6, reach: 60, speed: 13, lead: 1.3 },
            { from: 3, to: 'goal', hold: 0.3, reach: 84, speed: 21, target: [101, 37.8] },
        ],
        runs: [
            [2, 's0', 0.1, JOG, [21, 53]], [2, 's2', 0.3, JOG, [34, 42]],
            [0, 's0', 0.2, RUN, [16, 34]], [0, 'e1', 0, 4.5, [23, 26], [38, 28]], [0, 's2', 0.2, RUN, [14, 32]],
            [1, 's0', 0.3, JOG, [23, 11]], [1, 'e1', 1, RUN, [36, 12], [48, 20]], [1, 's3', 0, SPRINT, [50, 20], [70, 25]], [1, 's4', 0.2, JOG, [72, 26]],
            [3, 's0', 0.3, JOG, [62, 10]], [3, 's4', 0, SPRINT, [80, 17], [92, 27]],
            [4, 's0', 0.5, JOG, [50, 48]], [4, 's4', 0.2, JOG, [60, 42]],
            [5, 'e1', 0.4, JOG, [60, 27]], [5, 's3', 0.2, SPRINT, [72, 38], [84, 42]],
        ],
        stages: [['start'], ['s0'], ['e1'], ['s2'], ['s3'], ['s4'], ['s5']],
        phases: [['start'], ['e1'], ['s3'], ['s4']],
        trails: [[0, ['e1'], ['s2']], [1, ['e1', 1], ['e3']], [3, ['s4'], ['s5']], [5, ['s3'], ['e4']]],
        scan: [['e3'], ['s4']],
    },
    'overload-switch-weakside-isolation': {
        passes: [
            { from: 0, to: 2, hold: 0.7, speed: 12 },
            { from: 2, to: 0, hold: 0.6, speed: 12 },
            { from: 0, to: 1, hold: 0.7, speed: 13.5, lead: 0.9 },
            { from: 1, to: 3, hold: 0.5, speed: 14.5, lead: 1 },
            { from: 3, to: 5, hold: 0.5, speed: 11 },
            { from: 5, to: 3, hold: 0, speed: 13, lead: 1.4 },
            { from: 3, to: 4, hold: 0.5, reach: 77, speed: 12, lead: 0.9 },
            { from: 4, to: 'goal', hold: 0, speed: 20, target: [101, 37] },
        ],
        runs: [
            [2, 's0', 0.3, JOG, [19.5, 52]], [2, 's2', 0.4, JOG, [34, 36.5]],
            [4, 's0', 0, RUN, [42, 57]], [4, 's3', 0.3, JOG, [44.5, 49.5]], [4, 's4', 0, SPRINT, [66, 40], [90.5, 27.5]], [4, 'e5', 0.9, SPRINT, [76.5, 50]],
            [3, 's0', 0, JOG, [53, 19]], [3, 's2', 0.7, RUN, [41.5, 3.5]], [3, 's4', 0.2, SPRINT, [61.5, 12], [92.5, 10]],
            [5, 's0', 0.3, JOG, [72, 33.5]], [5, 's3', 0.8, RUN, [45, 21]], [5, 's5', 0.3, JOG, [66, 24]],
            [0, 's0', 0, WALK, [10.5, 29]],
            [1, 's0', 0.2, JOG, [27.5, 18.5]], [1, 's1', 0.3, SPRINT, [13.5, 7]], [1, 's3', 0.3, JOG, [28, 18]],
        ],
        stages: [['start'], ['s1'], ['s2'], ['s3'], ['s4'], ['s5'], ['s6'], ['s7']],
        phases: [['start'], ['s2'], ['s4'], ['s6']],
        trails: [[1, ['s1'], ['e2']], [5, ['s3'], ['e4']], [3, ['s4'], ['e5']], [4, ['s4'], ['e6']]],
        scan: [['e1'], ['s2']],
    },
    'wide-overlap-cutback-late-runner': {
        passes: [
            { from: 0, to: 1, hold: 0.7, speed: 12 },
            { from: 1, to: 3, hold: 0.6, speed: 11, lead: 0.8 },
            { from: 3, to: 1, hold: 0.5, speed: 14, lead: 1.2 },
            { from: 1, to: 4, hold: 0.4, reach: 84, speed: 14, lead: 0.5 },
            { from: 4, to: 'goal', hold: 0, speed: 19, target: [101, 38.2] },
        ],
        runs: [
            [1, 's0', 0.4, JOG, [20.5, 9.5]], [1, 's1', 0.1, SPRINT, [32, 5], [49, 5], [70, 7], [86, 11]], [1, 's3', 0, JOG, [90, 14]],
            [2, 's0', 0.6, JOG, [28.5, 42]], [2, 's1', 0.3, JOG, [40, 33.5]],
            [3, 's0', 0.2, RUN, [31, 25]], [3, 's2', 0.1, RUN, [62, 28]],
            [5, 's0', 0.4, JOG, [66, 34]], [5, 'e2', 0.3, SPRINT, [78, 33], [89.5, 26.5]],
            [4, 's0', 1, WALK, [50, 43.5]], [4, 's2', 0.2, 4.5, [68, 44]], [4, 'e2', 1.5, SPRINT, [80, 41], [92, 37]],
            [0, 's0', 0, WALK, [13, 29.5]],
        ],
        stages: [['start'], ['s1'], ['s2'], ['e2'], ['s3'], ['s4']],
        phases: [['start'], ['s1'], ['s2'], ['s3']],
        trails: [[1, ['s1'], ['e2']], [2, ['s1'], ['e2']], [4, ['e2'], ['e3']]],
        scan: [['s3', -0.6], ['s3']],
    },
    'vertical-target-weakside-pinch': {
        passes: [
            { from: 0, to: 2, hold: 0.7, speed: 12 },
            { from: 2, to: 0, hold: 0.2, speed: 12, lead: 0.6 },
            { from: 0, to: 1, hold: 0.2, speed: 13, lead: 1.5 },
            { from: 1, to: 5, hold: 0.8, speed: 15, lead: 0.8 },
            { from: 5, to: 4, hold: 0, speed: 9, lead: 0.6 },
            { from: 4, to: 'goal', hold: 0.6, reach: 87, speed: 21, target: [101, 26] },
        ],
        runs: [
            [2, 's0', 0.2, JOG, [22, 59]], [2, 's2', 0, JOG, [33.5, 42]],
            [1, 's1', 0.3, JOG, [18, 6]], [1, 'e2', 0, RUN, [23.5, 13.5]], [1, 's3', 1.1, JOG, [39, 20]],
            [3, 's2', 0, RUN, [38.5, 5.5]], [3, 's4', 0.9, RUN, [72, 12]],
            [4, 's1', 0.5, JOG, [38, 44]], [4, 's3', 0, SPRINT, [57.5, 37.5], [70, 37], [89, 37.5]], [4, 'e4', 0.6, 6.5, [94, 23]], [4, 's5', 0.1, JOG, [91.5, 33]],
            [5, 's2', 0, JOG, [59, 18.5]], [5, 's4', 0.8, SPRINT, [64.5, 16.5], [83, 21]],
            [0, 's0', 1.6, WALK, [9, 35]],
        ],
        stages: [['start'], ['s1'], ['s2'], ['s3'], ['s4'], ['e4'], ['s5']],
        phases: [['start'], ['s2'], ['s4'], ['s5']],
        trails: [[3, ['s2'], ['s3']], [4, ['s3'], ['s5']], [5, ['s2'], ['e3']]],
        scan: [['s3', -0.6], ['s3']],
    },
};
