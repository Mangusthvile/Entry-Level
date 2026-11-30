/*
  Icons for the fight screen: Phosphor icons (npm "@phosphor-icons/core", MIT).
  PLAN.md section 12 picks the filled set. The Fight Lab also tries the other
  weights (duotone, bold, regular, light), so the layouts can be compared;
  whichever weights aren't chosen get removed at the end of Stage 5.

  Like the main game's icons, each one takes the colour of the text around it.

  Use:  ficon('writeCode')  or  ficon('writeCode', 'icon--lg', 'duotone')
  The weight can also come from the screen: setFightIconWeight('bold').

  This file was written by a small script; to add an icon, add an import for
  each weight and a line in the table below.
*/

import fill_skill from '@phosphor-icons/core/assets/fill/cpu-fill.svg?url';
import fill_portfolio from '@phosphor-icons/core/assets/fill/stack-fill.svg?url';
import fill_network from '@phosphor-icons/core/assets/fill/share-network-fill.svg?url';
import fill_grades from '@phosphor-icons/core/assets/fill/graduation-cap-fill.svg?url';
import fill_energy from '@phosphor-icons/core/assets/fill/lightning-fill.svg?url';
import fill_money from '@phosphor-icons/core/assets/fill/coins-fill.svg?url';
import fill_writeCode from '@phosphor-icons/core/assets/fill/code-fill.svg?url';
import fill_showPortfolio from '@phosphor-icons/core/assets/fill/presentation-chart-fill.svg?url';
import fill_teammate from '@phosphor-icons/core/assets/fill/users-three-fill.svg?url';
import fill_referral from '@phosphor-icons/core/assets/fill/handshake-fill.svg?url';
import fill_realExperience from '@phosphor-icons/core/assets/fill/briefcase-fill.svg?url';
import fill_userFeedback from '@phosphor-icons/core/assets/fill/chat-circle-dots-fill.svg?url';
import fill_fundamentals from '@phosphor-icons/core/assets/fill/book-open-fill.svg?url';
import fill_boilerplateBot from '@phosphor-icons/core/assets/fill/robot-fill.svg?url';
import fill_academicProbation from '@phosphor-icons/core/assets/fill/graduation-cap-fill.svg?url';
import fill_coffee from '@phosphor-icons/core/assets/fill/coffee-fill.svg?url';
import fill_dayOff from '@phosphor-icons/core/assets/fill/bed-fill.svg?url';
import fill_rubberDuck from '@phosphor-icons/core/assets/fill/bird-fill.svg?url';
import fill_mentorCall from '@phosphor-icons/core/assets/fill/phone-call-fill.svg?url';
import fill_info from '@phosphor-icons/core/assets/fill/info-fill.svg?url';
import fill_skull from '@phosphor-icons/core/assets/fill/skull-fill.svg?url';
import fill_lock from '@phosphor-icons/core/assets/fill/lock-fill.svg?url';
import fill_boss from '@phosphor-icons/core/assets/fill/sword-fill.svg?url';
import fill_avatar from '@phosphor-icons/core/assets/fill/user-circle-fill.svg?url';
import fill_star from '@phosphor-icons/core/assets/fill/star-fill.svg?url';
import fill_clock from '@phosphor-icons/core/assets/fill/clock-fill.svg?url';
import fill_play from '@phosphor-icons/core/assets/fill/play-fill.svg?url';
import fill_fast from '@phosphor-icons/core/assets/fill/fast-forward-fill.svg?url';
import fill_skip from '@phosphor-icons/core/assets/fill/skip-forward-fill.svg?url';
import fill_warning from '@phosphor-icons/core/assets/fill/warning-fill.svg?url';
import fill_trophy from '@phosphor-icons/core/assets/fill/trophy-fill.svg?url';
import fill_shield from '@phosphor-icons/core/assets/fill/shield-check-fill.svg?url';
import fill_heal from '@phosphor-icons/core/assets/fill/heart-fill.svg?url';
import fill_disable from '@phosphor-icons/core/assets/fill/prohibit-fill.svg?url';
import fill_stall from '@phosphor-icons/core/assets/fill/hourglass-high-fill.svg?url';
import fill_next from '@phosphor-icons/core/assets/fill/arrow-right-fill.svg?url';
import fill_close from '@phosphor-icons/core/assets/fill/x-fill.svg?url';
import fill_again from '@phosphor-icons/core/assets/fill/arrow-counter-clockwise-fill.svg?url';
import fill_flag from '@phosphor-icons/core/assets/fill/flag-checkered-fill.svg?url';
import fill_jobHunt from '@phosphor-icons/core/assets/fill/envelope-simple-fill.svg?url';
import fill_techInterview from '@phosphor-icons/core/assets/fill/chalkboard-teacher-fill.svg?url';
import fill_legacyCodebase from '@phosphor-icons/core/assets/fill/tree-structure-fill.svg?url';
import fill_deadline from '@phosphor-icons/core/assets/fill/alarm-fill.svg?url';
import fill_pitchMeeting from '@phosphor-icons/core/assets/fill/projector-screen-chart-fill.svg?url';
import fill_productionOutage from '@phosphor-icons/core/assets/fill/fire-fill.svg?url';
import fill_inbox from '@phosphor-icons/core/assets/fill/magnifying-glass-fill.svg?url';
import fill_commits from '@phosphor-icons/core/assets/fill/git-commit-fill.svg?url';
import fill_questions from '@phosphor-icons/core/assets/fill/microphone-stage-fill.svg?url';
import fill_incident from '@phosphor-icons/core/assets/fill/siren-fill.svg?url';
import fill_terminal from '@phosphor-icons/core/assets/fill/terminal-window-fill.svg?url';
import duotone_skill from '@phosphor-icons/core/assets/duotone/cpu-duotone.svg?url';
import duotone_portfolio from '@phosphor-icons/core/assets/duotone/stack-duotone.svg?url';
import duotone_network from '@phosphor-icons/core/assets/duotone/share-network-duotone.svg?url';
import duotone_grades from '@phosphor-icons/core/assets/duotone/graduation-cap-duotone.svg?url';
import duotone_energy from '@phosphor-icons/core/assets/duotone/lightning-duotone.svg?url';
import duotone_money from '@phosphor-icons/core/assets/duotone/coins-duotone.svg?url';
import duotone_writeCode from '@phosphor-icons/core/assets/duotone/code-duotone.svg?url';
import duotone_showPortfolio from '@phosphor-icons/core/assets/duotone/presentation-chart-duotone.svg?url';
import duotone_teammate from '@phosphor-icons/core/assets/duotone/users-three-duotone.svg?url';
import duotone_referral from '@phosphor-icons/core/assets/duotone/handshake-duotone.svg?url';
import duotone_realExperience from '@phosphor-icons/core/assets/duotone/briefcase-duotone.svg?url';
import duotone_userFeedback from '@phosphor-icons/core/assets/duotone/chat-circle-dots-duotone.svg?url';
import duotone_fundamentals from '@phosphor-icons/core/assets/duotone/book-open-duotone.svg?url';
import duotone_boilerplateBot from '@phosphor-icons/core/assets/duotone/robot-duotone.svg?url';
import duotone_academicProbation from '@phosphor-icons/core/assets/duotone/graduation-cap-duotone.svg?url';
import duotone_coffee from '@phosphor-icons/core/assets/duotone/coffee-duotone.svg?url';
import duotone_dayOff from '@phosphor-icons/core/assets/duotone/bed-duotone.svg?url';
import duotone_rubberDuck from '@phosphor-icons/core/assets/duotone/bird-duotone.svg?url';
import duotone_mentorCall from '@phosphor-icons/core/assets/duotone/phone-call-duotone.svg?url';
import duotone_info from '@phosphor-icons/core/assets/duotone/info-duotone.svg?url';
import duotone_skull from '@phosphor-icons/core/assets/duotone/skull-duotone.svg?url';
import duotone_lock from '@phosphor-icons/core/assets/duotone/lock-duotone.svg?url';
import duotone_boss from '@phosphor-icons/core/assets/duotone/sword-duotone.svg?url';
import duotone_avatar from '@phosphor-icons/core/assets/duotone/user-circle-duotone.svg?url';
import duotone_star from '@phosphor-icons/core/assets/duotone/star-duotone.svg?url';
import duotone_clock from '@phosphor-icons/core/assets/duotone/clock-duotone.svg?url';
import duotone_play from '@phosphor-icons/core/assets/duotone/play-duotone.svg?url';
import duotone_fast from '@phosphor-icons/core/assets/duotone/fast-forward-duotone.svg?url';
import duotone_skip from '@phosphor-icons/core/assets/duotone/skip-forward-duotone.svg?url';
import duotone_warning from '@phosphor-icons/core/assets/duotone/warning-duotone.svg?url';
import duotone_trophy from '@phosphor-icons/core/assets/duotone/trophy-duotone.svg?url';
import duotone_shield from '@phosphor-icons/core/assets/duotone/shield-check-duotone.svg?url';
import duotone_heal from '@phosphor-icons/core/assets/duotone/heart-duotone.svg?url';
import duotone_disable from '@phosphor-icons/core/assets/duotone/prohibit-duotone.svg?url';
import duotone_stall from '@phosphor-icons/core/assets/duotone/hourglass-high-duotone.svg?url';
import duotone_next from '@phosphor-icons/core/assets/duotone/arrow-right-duotone.svg?url';
import duotone_close from '@phosphor-icons/core/assets/duotone/x-duotone.svg?url';
import duotone_again from '@phosphor-icons/core/assets/duotone/arrow-counter-clockwise-duotone.svg?url';
import duotone_flag from '@phosphor-icons/core/assets/duotone/flag-checkered-duotone.svg?url';
import duotone_jobHunt from '@phosphor-icons/core/assets/duotone/envelope-simple-duotone.svg?url';
import duotone_techInterview from '@phosphor-icons/core/assets/duotone/chalkboard-teacher-duotone.svg?url';
import duotone_legacyCodebase from '@phosphor-icons/core/assets/duotone/tree-structure-duotone.svg?url';
import duotone_deadline from '@phosphor-icons/core/assets/duotone/alarm-duotone.svg?url';
import duotone_pitchMeeting from '@phosphor-icons/core/assets/duotone/projector-screen-chart-duotone.svg?url';
import duotone_productionOutage from '@phosphor-icons/core/assets/duotone/fire-duotone.svg?url';
import duotone_inbox from '@phosphor-icons/core/assets/duotone/magnifying-glass-duotone.svg?url';
import duotone_commits from '@phosphor-icons/core/assets/duotone/git-commit-duotone.svg?url';
import duotone_questions from '@phosphor-icons/core/assets/duotone/microphone-stage-duotone.svg?url';
import duotone_incident from '@phosphor-icons/core/assets/duotone/siren-duotone.svg?url';
import duotone_terminal from '@phosphor-icons/core/assets/duotone/terminal-window-duotone.svg?url';
import bold_skill from '@phosphor-icons/core/assets/bold/cpu-bold.svg?url';
import bold_portfolio from '@phosphor-icons/core/assets/bold/stack-bold.svg?url';
import bold_network from '@phosphor-icons/core/assets/bold/share-network-bold.svg?url';
import bold_grades from '@phosphor-icons/core/assets/bold/graduation-cap-bold.svg?url';
import bold_energy from '@phosphor-icons/core/assets/bold/lightning-bold.svg?url';
import bold_money from '@phosphor-icons/core/assets/bold/coins-bold.svg?url';
import bold_writeCode from '@phosphor-icons/core/assets/bold/code-bold.svg?url';
import bold_showPortfolio from '@phosphor-icons/core/assets/bold/presentation-chart-bold.svg?url';
import bold_teammate from '@phosphor-icons/core/assets/bold/users-three-bold.svg?url';
import bold_referral from '@phosphor-icons/core/assets/bold/handshake-bold.svg?url';
import bold_realExperience from '@phosphor-icons/core/assets/bold/briefcase-bold.svg?url';
import bold_userFeedback from '@phosphor-icons/core/assets/bold/chat-circle-dots-bold.svg?url';
import bold_fundamentals from '@phosphor-icons/core/assets/bold/book-open-bold.svg?url';
import bold_boilerplateBot from '@phosphor-icons/core/assets/bold/robot-bold.svg?url';
import bold_academicProbation from '@phosphor-icons/core/assets/bold/graduation-cap-bold.svg?url';
import bold_coffee from '@phosphor-icons/core/assets/bold/coffee-bold.svg?url';
import bold_dayOff from '@phosphor-icons/core/assets/bold/bed-bold.svg?url';
import bold_rubberDuck from '@phosphor-icons/core/assets/bold/bird-bold.svg?url';
import bold_mentorCall from '@phosphor-icons/core/assets/bold/phone-call-bold.svg?url';
import bold_info from '@phosphor-icons/core/assets/bold/info-bold.svg?url';
import bold_skull from '@phosphor-icons/core/assets/bold/skull-bold.svg?url';
import bold_lock from '@phosphor-icons/core/assets/bold/lock-bold.svg?url';
import bold_boss from '@phosphor-icons/core/assets/bold/sword-bold.svg?url';
import bold_avatar from '@phosphor-icons/core/assets/bold/user-circle-bold.svg?url';
import bold_star from '@phosphor-icons/core/assets/bold/star-bold.svg?url';
import bold_clock from '@phosphor-icons/core/assets/bold/clock-bold.svg?url';
import bold_play from '@phosphor-icons/core/assets/bold/play-bold.svg?url';
import bold_fast from '@phosphor-icons/core/assets/bold/fast-forward-bold.svg?url';
import bold_skip from '@phosphor-icons/core/assets/bold/skip-forward-bold.svg?url';
import bold_warning from '@phosphor-icons/core/assets/bold/warning-bold.svg?url';
import bold_trophy from '@phosphor-icons/core/assets/bold/trophy-bold.svg?url';
import bold_shield from '@phosphor-icons/core/assets/bold/shield-check-bold.svg?url';
import bold_heal from '@phosphor-icons/core/assets/bold/heart-bold.svg?url';
import bold_disable from '@phosphor-icons/core/assets/bold/prohibit-bold.svg?url';
import bold_stall from '@phosphor-icons/core/assets/bold/hourglass-high-bold.svg?url';
import bold_next from '@phosphor-icons/core/assets/bold/arrow-right-bold.svg?url';
import bold_close from '@phosphor-icons/core/assets/bold/x-bold.svg?url';
import bold_again from '@phosphor-icons/core/assets/bold/arrow-counter-clockwise-bold.svg?url';
import bold_flag from '@phosphor-icons/core/assets/bold/flag-checkered-bold.svg?url';
import bold_jobHunt from '@phosphor-icons/core/assets/bold/envelope-simple-bold.svg?url';
import bold_techInterview from '@phosphor-icons/core/assets/bold/chalkboard-teacher-bold.svg?url';
import bold_legacyCodebase from '@phosphor-icons/core/assets/bold/tree-structure-bold.svg?url';
import bold_deadline from '@phosphor-icons/core/assets/bold/alarm-bold.svg?url';
import bold_pitchMeeting from '@phosphor-icons/core/assets/bold/projector-screen-chart-bold.svg?url';
import bold_productionOutage from '@phosphor-icons/core/assets/bold/fire-bold.svg?url';
import bold_inbox from '@phosphor-icons/core/assets/bold/magnifying-glass-bold.svg?url';
import bold_commits from '@phosphor-icons/core/assets/bold/git-commit-bold.svg?url';
import bold_questions from '@phosphor-icons/core/assets/bold/microphone-stage-bold.svg?url';
import bold_incident from '@phosphor-icons/core/assets/bold/siren-bold.svg?url';
import bold_terminal from '@phosphor-icons/core/assets/bold/terminal-window-bold.svg?url';
import regular_skill from '@phosphor-icons/core/assets/regular/cpu.svg?url';
import regular_portfolio from '@phosphor-icons/core/assets/regular/stack.svg?url';
import regular_network from '@phosphor-icons/core/assets/regular/share-network.svg?url';
import regular_grades from '@phosphor-icons/core/assets/regular/graduation-cap.svg?url';
import regular_energy from '@phosphor-icons/core/assets/regular/lightning.svg?url';
import regular_money from '@phosphor-icons/core/assets/regular/coins.svg?url';
import regular_writeCode from '@phosphor-icons/core/assets/regular/code.svg?url';
import regular_showPortfolio from '@phosphor-icons/core/assets/regular/presentation-chart.svg?url';
import regular_teammate from '@phosphor-icons/core/assets/regular/users-three.svg?url';
import regular_referral from '@phosphor-icons/core/assets/regular/handshake.svg?url';
import regular_realExperience from '@phosphor-icons/core/assets/regular/briefcase.svg?url';
import regular_userFeedback from '@phosphor-icons/core/assets/regular/chat-circle-dots.svg?url';
import regular_fundamentals from '@phosphor-icons/core/assets/regular/book-open.svg?url';
import regular_boilerplateBot from '@phosphor-icons/core/assets/regular/robot.svg?url';
import regular_academicProbation from '@phosphor-icons/core/assets/regular/graduation-cap.svg?url';
import regular_coffee from '@phosphor-icons/core/assets/regular/coffee.svg?url';
import regular_dayOff from '@phosphor-icons/core/assets/regular/bed.svg?url';
import regular_rubberDuck from '@phosphor-icons/core/assets/regular/bird.svg?url';
import regular_mentorCall from '@phosphor-icons/core/assets/regular/phone-call.svg?url';
import regular_info from '@phosphor-icons/core/assets/regular/info.svg?url';
import regular_skull from '@phosphor-icons/core/assets/regular/skull.svg?url';
import regular_lock from '@phosphor-icons/core/assets/regular/lock.svg?url';
import regular_boss from '@phosphor-icons/core/assets/regular/sword.svg?url';
import regular_avatar from '@phosphor-icons/core/assets/regular/user-circle.svg?url';
import regular_star from '@phosphor-icons/core/assets/regular/star.svg?url';
import regular_clock from '@phosphor-icons/core/assets/regular/clock.svg?url';
import regular_play from '@phosphor-icons/core/assets/regular/play.svg?url';
import regular_fast from '@phosphor-icons/core/assets/regular/fast-forward.svg?url';
import regular_skip from '@phosphor-icons/core/assets/regular/skip-forward.svg?url';
import regular_warning from '@phosphor-icons/core/assets/regular/warning.svg?url';
import regular_trophy from '@phosphor-icons/core/assets/regular/trophy.svg?url';
import regular_shield from '@phosphor-icons/core/assets/regular/shield-check.svg?url';
import regular_heal from '@phosphor-icons/core/assets/regular/heart.svg?url';
import regular_disable from '@phosphor-icons/core/assets/regular/prohibit.svg?url';
import regular_stall from '@phosphor-icons/core/assets/regular/hourglass-high.svg?url';
import regular_next from '@phosphor-icons/core/assets/regular/arrow-right.svg?url';
import regular_close from '@phosphor-icons/core/assets/regular/x.svg?url';
import regular_again from '@phosphor-icons/core/assets/regular/arrow-counter-clockwise.svg?url';
import regular_flag from '@phosphor-icons/core/assets/regular/flag-checkered.svg?url';
import regular_jobHunt from '@phosphor-icons/core/assets/regular/envelope-simple.svg?url';
import regular_techInterview from '@phosphor-icons/core/assets/regular/chalkboard-teacher.svg?url';
import regular_legacyCodebase from '@phosphor-icons/core/assets/regular/tree-structure.svg?url';
import regular_deadline from '@phosphor-icons/core/assets/regular/alarm.svg?url';
import regular_pitchMeeting from '@phosphor-icons/core/assets/regular/projector-screen-chart.svg?url';
import regular_productionOutage from '@phosphor-icons/core/assets/regular/fire.svg?url';
import regular_inbox from '@phosphor-icons/core/assets/regular/magnifying-glass.svg?url';
import regular_commits from '@phosphor-icons/core/assets/regular/git-commit.svg?url';
import regular_questions from '@phosphor-icons/core/assets/regular/microphone-stage.svg?url';
import regular_incident from '@phosphor-icons/core/assets/regular/siren.svg?url';
import regular_terminal from '@phosphor-icons/core/assets/regular/terminal-window.svg?url';
import light_skill from '@phosphor-icons/core/assets/light/cpu-light.svg?url';
import light_portfolio from '@phosphor-icons/core/assets/light/stack-light.svg?url';
import light_network from '@phosphor-icons/core/assets/light/share-network-light.svg?url';
import light_grades from '@phosphor-icons/core/assets/light/graduation-cap-light.svg?url';
import light_energy from '@phosphor-icons/core/assets/light/lightning-light.svg?url';
import light_money from '@phosphor-icons/core/assets/light/coins-light.svg?url';
import light_writeCode from '@phosphor-icons/core/assets/light/code-light.svg?url';
import light_showPortfolio from '@phosphor-icons/core/assets/light/presentation-chart-light.svg?url';
import light_teammate from '@phosphor-icons/core/assets/light/users-three-light.svg?url';
import light_referral from '@phosphor-icons/core/assets/light/handshake-light.svg?url';
import light_realExperience from '@phosphor-icons/core/assets/light/briefcase-light.svg?url';
import light_userFeedback from '@phosphor-icons/core/assets/light/chat-circle-dots-light.svg?url';
import light_fundamentals from '@phosphor-icons/core/assets/light/book-open-light.svg?url';
import light_boilerplateBot from '@phosphor-icons/core/assets/light/robot-light.svg?url';
import light_academicProbation from '@phosphor-icons/core/assets/light/graduation-cap-light.svg?url';
import light_coffee from '@phosphor-icons/core/assets/light/coffee-light.svg?url';
import light_dayOff from '@phosphor-icons/core/assets/light/bed-light.svg?url';
import light_rubberDuck from '@phosphor-icons/core/assets/light/bird-light.svg?url';
import light_mentorCall from '@phosphor-icons/core/assets/light/phone-call-light.svg?url';
import light_info from '@phosphor-icons/core/assets/light/info-light.svg?url';
import light_skull from '@phosphor-icons/core/assets/light/skull-light.svg?url';
import light_lock from '@phosphor-icons/core/assets/light/lock-light.svg?url';
import light_boss from '@phosphor-icons/core/assets/light/sword-light.svg?url';
import light_avatar from '@phosphor-icons/core/assets/light/user-circle-light.svg?url';
import light_star from '@phosphor-icons/core/assets/light/star-light.svg?url';
import light_clock from '@phosphor-icons/core/assets/light/clock-light.svg?url';
import light_play from '@phosphor-icons/core/assets/light/play-light.svg?url';
import light_fast from '@phosphor-icons/core/assets/light/fast-forward-light.svg?url';
import light_skip from '@phosphor-icons/core/assets/light/skip-forward-light.svg?url';
import light_warning from '@phosphor-icons/core/assets/light/warning-light.svg?url';
import light_trophy from '@phosphor-icons/core/assets/light/trophy-light.svg?url';
import light_shield from '@phosphor-icons/core/assets/light/shield-check-light.svg?url';
import light_heal from '@phosphor-icons/core/assets/light/heart-light.svg?url';
import light_disable from '@phosphor-icons/core/assets/light/prohibit-light.svg?url';
import light_stall from '@phosphor-icons/core/assets/light/hourglass-high-light.svg?url';
import light_next from '@phosphor-icons/core/assets/light/arrow-right-light.svg?url';
import light_close from '@phosphor-icons/core/assets/light/x-light.svg?url';
import light_again from '@phosphor-icons/core/assets/light/arrow-counter-clockwise-light.svg?url';
import light_flag from '@phosphor-icons/core/assets/light/flag-checkered-light.svg?url';
import light_jobHunt from '@phosphor-icons/core/assets/light/envelope-simple-light.svg?url';
import light_techInterview from '@phosphor-icons/core/assets/light/chalkboard-teacher-light.svg?url';
import light_legacyCodebase from '@phosphor-icons/core/assets/light/tree-structure-light.svg?url';
import light_deadline from '@phosphor-icons/core/assets/light/alarm-light.svg?url';
import light_pitchMeeting from '@phosphor-icons/core/assets/light/projector-screen-chart-light.svg?url';
import light_productionOutage from '@phosphor-icons/core/assets/light/fire-light.svg?url';
import light_inbox from '@phosphor-icons/core/assets/light/magnifying-glass-light.svg?url';
import light_commits from '@phosphor-icons/core/assets/light/git-commit-light.svg?url';
import light_questions from '@phosphor-icons/core/assets/light/microphone-stage-light.svg?url';
import light_incident from '@phosphor-icons/core/assets/light/siren-light.svg?url';
import light_terminal from '@phosphor-icons/core/assets/light/terminal-window-light.svg?url';

const ICONS = {
  fill: { skill: fill_skill, portfolio: fill_portfolio, network: fill_network, grades: fill_grades, energy: fill_energy, money: fill_money, writeCode: fill_writeCode, showPortfolio: fill_showPortfolio, teammate: fill_teammate, referral: fill_referral, realExperience: fill_realExperience, userFeedback: fill_userFeedback, fundamentals: fill_fundamentals, boilerplateBot: fill_boilerplateBot, academicProbation: fill_academicProbation, coffee: fill_coffee, dayOff: fill_dayOff, rubberDuck: fill_rubberDuck, mentorCall: fill_mentorCall, info: fill_info, skull: fill_skull, lock: fill_lock, boss: fill_boss, avatar: fill_avatar, star: fill_star, clock: fill_clock, play: fill_play, fast: fill_fast, skip: fill_skip, warning: fill_warning, trophy: fill_trophy, shield: fill_shield, heal: fill_heal, disable: fill_disable, stall: fill_stall, next: fill_next, close: fill_close, again: fill_again, flag: fill_flag, jobHunt: fill_jobHunt, techInterview: fill_techInterview, legacyCodebase: fill_legacyCodebase, deadline: fill_deadline, pitchMeeting: fill_pitchMeeting, productionOutage: fill_productionOutage, inbox: fill_inbox, commits: fill_commits, questions: fill_questions, incident: fill_incident, terminal: fill_terminal },
  duotone: { skill: duotone_skill, portfolio: duotone_portfolio, network: duotone_network, grades: duotone_grades, energy: duotone_energy, money: duotone_money, writeCode: duotone_writeCode, showPortfolio: duotone_showPortfolio, teammate: duotone_teammate, referral: duotone_referral, realExperience: duotone_realExperience, userFeedback: duotone_userFeedback, fundamentals: duotone_fundamentals, boilerplateBot: duotone_boilerplateBot, academicProbation: duotone_academicProbation, coffee: duotone_coffee, dayOff: duotone_dayOff, rubberDuck: duotone_rubberDuck, mentorCall: duotone_mentorCall, info: duotone_info, skull: duotone_skull, lock: duotone_lock, boss: duotone_boss, avatar: duotone_avatar, star: duotone_star, clock: duotone_clock, play: duotone_play, fast: duotone_fast, skip: duotone_skip, warning: duotone_warning, trophy: duotone_trophy, shield: duotone_shield, heal: duotone_heal, disable: duotone_disable, stall: duotone_stall, next: duotone_next, close: duotone_close, again: duotone_again, flag: duotone_flag, jobHunt: duotone_jobHunt, techInterview: duotone_techInterview, legacyCodebase: duotone_legacyCodebase, deadline: duotone_deadline, pitchMeeting: duotone_pitchMeeting, productionOutage: duotone_productionOutage, inbox: duotone_inbox, commits: duotone_commits, questions: duotone_questions, incident: duotone_incident, terminal: duotone_terminal },
  bold: { skill: bold_skill, portfolio: bold_portfolio, network: bold_network, grades: bold_grades, energy: bold_energy, money: bold_money, writeCode: bold_writeCode, showPortfolio: bold_showPortfolio, teammate: bold_teammate, referral: bold_referral, realExperience: bold_realExperience, userFeedback: bold_userFeedback, fundamentals: bold_fundamentals, boilerplateBot: bold_boilerplateBot, academicProbation: bold_academicProbation, coffee: bold_coffee, dayOff: bold_dayOff, rubberDuck: bold_rubberDuck, mentorCall: bold_mentorCall, info: bold_info, skull: bold_skull, lock: bold_lock, boss: bold_boss, avatar: bold_avatar, star: bold_star, clock: bold_clock, play: bold_play, fast: bold_fast, skip: bold_skip, warning: bold_warning, trophy: bold_trophy, shield: bold_shield, heal: bold_heal, disable: bold_disable, stall: bold_stall, next: bold_next, close: bold_close, again: bold_again, flag: bold_flag, jobHunt: bold_jobHunt, techInterview: bold_techInterview, legacyCodebase: bold_legacyCodebase, deadline: bold_deadline, pitchMeeting: bold_pitchMeeting, productionOutage: bold_productionOutage, inbox: bold_inbox, commits: bold_commits, questions: bold_questions, incident: bold_incident, terminal: bold_terminal },
  regular: { skill: regular_skill, portfolio: regular_portfolio, network: regular_network, grades: regular_grades, energy: regular_energy, money: regular_money, writeCode: regular_writeCode, showPortfolio: regular_showPortfolio, teammate: regular_teammate, referral: regular_referral, realExperience: regular_realExperience, userFeedback: regular_userFeedback, fundamentals: regular_fundamentals, boilerplateBot: regular_boilerplateBot, academicProbation: regular_academicProbation, coffee: regular_coffee, dayOff: regular_dayOff, rubberDuck: regular_rubberDuck, mentorCall: regular_mentorCall, info: regular_info, skull: regular_skull, lock: regular_lock, boss: regular_boss, avatar: regular_avatar, star: regular_star, clock: regular_clock, play: regular_play, fast: regular_fast, skip: regular_skip, warning: regular_warning, trophy: regular_trophy, shield: regular_shield, heal: regular_heal, disable: regular_disable, stall: regular_stall, next: regular_next, close: regular_close, again: regular_again, flag: regular_flag, jobHunt: regular_jobHunt, techInterview: regular_techInterview, legacyCodebase: regular_legacyCodebase, deadline: regular_deadline, pitchMeeting: regular_pitchMeeting, productionOutage: regular_productionOutage, inbox: regular_inbox, commits: regular_commits, questions: regular_questions, incident: regular_incident, terminal: regular_terminal },
  light: { skill: light_skill, portfolio: light_portfolio, network: light_network, grades: light_grades, energy: light_energy, money: light_money, writeCode: light_writeCode, showPortfolio: light_showPortfolio, teammate: light_teammate, referral: light_referral, realExperience: light_realExperience, userFeedback: light_userFeedback, fundamentals: light_fundamentals, boilerplateBot: light_boilerplateBot, academicProbation: light_academicProbation, coffee: light_coffee, dayOff: light_dayOff, rubberDuck: light_rubberDuck, mentorCall: light_mentorCall, info: light_info, skull: light_skull, lock: light_lock, boss: light_boss, avatar: light_avatar, star: light_star, clock: light_clock, play: light_play, fast: light_fast, skip: light_skip, warning: light_warning, trophy: light_trophy, shield: light_shield, heal: light_heal, disable: light_disable, stall: light_stall, next: light_next, close: light_close, again: light_again, flag: light_flag, jobHunt: light_jobHunt, techInterview: light_techInterview, legacyCodebase: light_legacyCodebase, deadline: light_deadline, pitchMeeting: light_pitchMeeting, productionOutage: light_productionOutage, inbox: light_inbox, commits: light_commits, questions: light_questions, incident: light_incident, terminal: light_terminal },
};

let weight = 'fill';

// Which set ficon() uses when none is given (each Fight Lab layout picks one).
export function setFightIconWeight(w) {
  weight = ICONS[w] ? w : 'fill';
}

export function ficon(name, size = '', w = weight) {
  const url = ICONS[w][name];
  if (!url) throw new Error(`No fight icon named "${name}". Add it in src/ui/fightIcons.js.`);
  return `<i class="icon ${size}" style="--i: url(&quot;${url}&quot;)" aria-hidden="true"></i>`;
}
