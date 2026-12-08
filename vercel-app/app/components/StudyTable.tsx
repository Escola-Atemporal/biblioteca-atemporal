import type { Course } from "../../lib/guided-course";
import styles from "./guided-study.module.css";

export default function StudyTable({table}: {table: NonNullable<Course["lessons"][number]["table"]>}) {
  return <div className={styles.caseTable}><table>
      <caption>{table.caption}</caption>
      <thead><tr>{table.headers.map(header => <th scope="col" key={header}>{header}</th>)}</tr></thead>
      <tbody>{table.rows.map((row, n) => <tr key={n}>
        <th scope="row">{row[0]}</th>{row.slice(1).map((cell, col) => <td key={col}>{cell}</td>)}
      </tr>)}</tbody>
    </table></div>;
}
