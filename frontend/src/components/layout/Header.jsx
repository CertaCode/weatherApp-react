import PropTypes from "prop-types";
import searchbar from "../../assets/searchBar-icon.svg";
import "./Header.css";

export default function Header({ onSearch }) {
  const handleSubmit = (event) => {
    event.preventDefault();
    onSearch(new FormData(event.currentTarget).get("city").trim());
  };

  return (
    <header className="app-header">
      <section className="app-header__inner">
        <div className="app-header__title">
          <h1>FishWeather</h1>
        </div>
        <div className="app-header__group">
          <form onSubmit={handleSubmit} className="app-header__form">
            <div className="searchbar-icon">
              <img src={searchbar} />
            </div>
            <input
              type="text"
              name="city"
              aria-label="Search city"
              placeholder="Search"
              content="test"
              className="app-header__input"></input>
          </form>
        </div>
      </section>
    </header>
  );
}

Header.propTypes = {
  onSearch: PropTypes.func.isRequired,
};
