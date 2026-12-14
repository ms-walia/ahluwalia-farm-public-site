import TrackForm from '@/components/TrackForm';
export const metadata = { title: 'Track your order', description: 'Check the status of your Ahluwalia Farm order.' };
export default function TrackPage() { return <main><div className="pagehead"><h1>Track order</h1><p className="lead">Enter your order number and the phone number you ordered with.</p></div><TrackForm /></main>; }
