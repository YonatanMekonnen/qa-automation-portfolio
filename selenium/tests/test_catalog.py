import pytest

from pages.catalog_page import CatalogPage


@pytest.mark.smoke
@pytest.mark.mobile
def test_catalogue_lists_products_with_price_and_stock(driver, base_url):
    catalog = CatalogPage(driver, base_url).open()
    assert len(catalog.cards()) == 6
    assert catalog.price_of("Wildflower Honey 500g") == "$12.50"
    assert catalog.stock_of("Wildflower Honey 500g") == "20 in stock"


def test_out_of_stock_product_cannot_be_added(driver, base_url):
    catalog = CatalogPage(driver, base_url).open()
    assert catalog.stock_of("Forest Honey Gift Box") == "Out of stock"
    assert not catalog.add_button("Forest Honey Gift Box").is_enabled()


@pytest.mark.mobile
def test_search_narrows_results(driver, base_url):
    catalog = CatalogPage(driver, base_url).open()
    catalog.search("honeycomb")
    catalog.wait_for_text(catalog.RESULT_COUNT, "1 product")
    assert [c.text.splitlines()[0] for c in catalog.cards()] == ["Raw Honeycomb 250g"]
    assert "q=honeycomb" in driver.current_url


def test_search_without_results_shows_empty_state(driver, base_url):
    catalog = CatalogPage(driver, base_url).open()
    catalog.search("chocolate")
    assert catalog.find(catalog.EMPTY_STATE).is_displayed()
    assert catalog.text_of(catalog.RESULT_COUNT) == "0 products"


def test_html_in_search_is_shown_as_text(driver, base_url):
    payload = '"><img src=x onerror=alert(1)>'
    catalog = CatalogPage(driver, base_url)
    catalog.open_path("/#/?q=%22%3E%3Cimg%20src%3Dx%20onerror%3Dalert(1)%3E")
    catalog.find(catalog.EMPTY_STATE)
    assert catalog.find(catalog.SEARCH_INPUT).get_attribute("value") == payload
    # An alert would mean the payload ran as script.
    assert driver.execute_script("return document.querySelectorAll('main img').length") == 0
