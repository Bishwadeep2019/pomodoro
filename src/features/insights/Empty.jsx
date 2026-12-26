import Icon from '../../ui/Icon.jsx';

/** What a section says while there is nothing to draw. */
export default function Empty({ icon, text }) {
  return (
    <div className="ui-empty insights__empty">
      <Icon name={icon} />
      <p>{text}</p>
    </div>
  );
}
