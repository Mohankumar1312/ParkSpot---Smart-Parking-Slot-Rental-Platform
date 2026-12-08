import { Link } from 'react-router-dom';

export default function SlotCard({ slot }) {
  const { _id, title, address, pricing, vehicleTypes, totalSlots, photos } = slot;

  return (
    <div className="slot-card">
      <div className="slot-card-img">
        {photos?.length > 0
          ? <img src={photos[0]} alt={title} />
          : <div className="slot-card-img-placeholder">🅿️</div>
        }
      </div>
      <div className="slot-card-body">
        <h3>{title}</h3>
        <p className="slot-address">{address}</p>
        <div className="slot-tags">
          {vehicleTypes.map(v => (
            <span key={v} className="tag">{v}</span>
          ))}
          <span className="tag">{totalSlots} slot{totalSlots > 1 ? 's' : ''}</span>
        </div>
        <div className="slot-pricing">
          {pricing.hourly && <span>₹{pricing.hourly}/hr</span>}
          {pricing.daily && <span>₹{pricing.daily}/day</span>}
          {pricing.monthly && <span>₹{pricing.monthly}/mo</span>}
        </div>
        <Link to={`/slots/${_id}`} className="btn-primary btn-sm">View & Book</Link>
      </div>
    </div>
  );
}
