const logos = import.meta.glob<string>('../../assets/consultingwhere-logo.svg', {
  eager: true,
  query: '?url',
  import: 'default',
});
const logo = Object.values(logos)[0];

/** The supplied ConsultingWhere logo, or a text wordmark until there is one. */
export function Brand() {
  return logo ? <img className="brand-logo" src={logo} alt="ConsultingWhere" /> : <span className="wordmark">ConsultingWhere</span>;
}
