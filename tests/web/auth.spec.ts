import { test, expect } from './fixtures';
import { users } from '../fixtures/test-data';

test.describe('Sign in', () => {
  test('shopper can sign in and sign out @smoke @mobile', async ({ login, page }) => {
    await login.open();
    await login.signIn(users.shopper.email, users.shopper.password);
    await expect(page).toHaveURL(/#\/$/);
    await expect(login.signOutButton).toBeVisible();
    await expect(login.signInLink).toBeHidden();

    await login.signOutButton.click();
    await expect(login.signInLink).toBeVisible();
  });

  test('wrong password shows an error and keeps the user on the form', async ({ login, page }) => {
    await login.open();
    await login.signIn(users.shopper.email, 'not-the-password');
    await expect(login.error).toHaveText('Email or password is incorrect.');
    await expect(page).toHaveURL(/#\/login/);
  });

  test('locked account is told it is locked', async ({ login }) => {
    await login.open();
    await login.signIn(users.locked.email, users.locked.password);
    await expect(login.error).toHaveText('This account is locked.');
  });

  test('empty form is rejected without a server error', async ({ login }) => {
    await login.open();
    await login.submit.click();
    await expect(login.error).toHaveText('Email and password are required.');
  });

  test('password field masks its input', async ({ login }) => {
    await login.open();
    await expect(login.password).toHaveAttribute('type', 'password');
  });

  test('visiting the cart signed out sends the user to sign in, then back', async ({ cart, login, page }) => {
    await cart.open();
    await expect(page).toHaveURL(/#\/login\?next=/);
    await login.signIn(users.shopper.email, users.shopper.password);
    await expect(page).toHaveURL(/#\/cart$/);
  });
});
