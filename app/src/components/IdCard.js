import { Mark } from './Logo';

export const initials = (name) => (name || 'P').trim().split(/\s+/).map((n) => n[0]).join('').toUpperCase().slice(0, 2);

export default function IdCard({ name, role, department, id }) {
  return (
    <div className="idcard">
      <div className="idcard-top"><span>Pariksha ID</span><Mark size={26} /></div>
      <div className="idcard-who">
        <span className="avatar avatar-lg">{initials(name)}</span>
        <div><strong>{name}</strong><span>{role}</span><span>{department}</span></div>
      </div>
      <p>{id}</p>
    </div>
  );
}
