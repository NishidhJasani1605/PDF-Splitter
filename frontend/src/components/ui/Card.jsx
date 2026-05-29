import { joinClasses } from "../../utils/classes";

function Card({ className = "", children }) {
  return <section className={joinClasses("glass-card p-6", className)}>{children}</section>;
}

export default Card;
