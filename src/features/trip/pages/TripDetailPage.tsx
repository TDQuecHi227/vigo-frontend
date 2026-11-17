import { useParams } from 'react-router-dom';
import TripPlannerPage from '@/features/trip-planner/pages/TripPlannerPage';
export default function TripDetailPage() {
  const { tripId = '' } = useParams();
  return <TripPlannerPage key={tripId} tripId={tripId} />;
}
