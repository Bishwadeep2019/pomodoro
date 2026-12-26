import Greeting from './Greeting.jsx';
import HabitsCard from './HabitsCard.jsx';
import MoodCard from './MoodCard.jsx';
import ScheduleCard from './ScheduleCard.jsx';
import TopThree from './TopThree.jsx';
import WaterCard from './WaterCard.jsx';
import { useMedia } from './useMedia.js';
import './today.scss';

/**
 * Wide screens get two columns that each keep their own height. Smaller ones get one list in reading
 * order, which the stylesheet turns into a grid on tablets. Both keep Tab order equal to what you see.
 */
export default function TodayPage() {
  const wide = useMedia('(min-width: 980px)'); // breakpoint lg
  return (
    <main className="page today">
      <Greeting />
      {wide ? (
        <div className="today__columns">
          <div className="today__column">
            <HabitsCard />
            <div className="today__pair">
              <TopThree />
              <MoodCard />
            </div>
          </div>
          <div className="today__column">
            <WaterCard />
            <ScheduleCard />
          </div>
        </div>
      ) : (
        <div className="today__stack">
          <HabitsCard />
          <TopThree />
          <ScheduleCard />
          <WaterCard />
          <MoodCard />
        </div>
      )}
    </main>
  );
}
