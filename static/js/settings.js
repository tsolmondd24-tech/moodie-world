/* ==========================================================================
   MOODIE WORLD — settings actions
   ========================================================================== */
(function () {
  const MW = window.MW;

  const profileForm = document.getElementById("profileForm");
  if (profileForm) {
    profileForm.addEventListener("submit", async (event) => {
      event.preventDefault();
      const button = profileForm.querySelector('[type="submit"]');
      MW.setLoading(button, true);
      try {
        const result = await MW.api("/api/profile", {
          method: "POST",
          body: {
            username: profileForm.elements.username.value.trim(),
            email: profileForm.elements.email.value.trim(),
          },
        });
        MW.toast(result.message, "success");
      } catch (error) {
        MW.toast(error.message, "error");
      } finally {
        MW.setLoading(button, false);
      }
    });
  }

  const passwordForm = document.getElementById("passwordForm");
  if (passwordForm) {
    passwordForm.addEventListener("submit", async (event) => {
      event.preventDefault();
      const button = passwordForm.querySelector('[type="submit"]');
      MW.setLoading(button, true);
      try {
        const result = await MW.api("/api/password", {
          method: "POST",
          body: {
            current: passwordForm.elements.current.value,
            new: passwordForm.elements.new.value,
          },
        });
        MW.toast(result.message, "success");
        passwordForm.reset();
      } catch (error) {
        MW.toast(error.message, "error");
      } finally {
        MW.setLoading(button, false);
      }
    });
  }

  const privacyForm = document.getElementById("privacyForm");
  if (privacyForm) {
    privacyForm.addEventListener("submit", async (event) => {
      event.preventDefault();
      const button = privacyForm.querySelector('[type="submit"]');
      MW.setLoading(button, true);
      try {
        const result = await MW.api("/api/privacy", {
          method: "POST",
          body: {
            private_mode: privacyForm.querySelector('[name="private_mode"]').checked,
            auto_clear_chat: privacyForm.querySelector('[name="auto_clear_chat"]').checked,
          },
        });
        MW.toast(result.message, "success");
      } catch (error) {
        MW.toast(error.message, "error");
      } finally {
        MW.setLoading(button, false);
      }
    });
  }

  const deleteDiaries = document.getElementById("deleteDiaries");
  if (deleteDiaries) {
    deleteDiaries.addEventListener("click", async () => {
      const confirmed = await MW.confirm({
        title: "Бүх diary устгах уу?",
        message:
          "Бүх өдрийн тэмдэглэл бүрмөсөн устана. Mood түүх, зоос, баатар, өрөө хэвээр үлдэнэ. Энэ үйлдлийг буцаах боломжгүй.",
        confirmText: "Устгах",
        danger: true,
        requireText: "УСТГАХ",
      });
      if (!confirmed) return;
      MW.setLoading(deleteDiaries, true);
      try {
        const endpoint =
          (document.getElementById("deleteAllEndpoint") || {}).value || "/api/diary/delete-all";
        const result = await MW.api(endpoint, {
          method: "POST",
          body: { confirm: "УСТГАХ" },
        });
        MW.toast(result.message, "success");
        setTimeout(() => window.location.reload(), 900);
      } catch (error) {
        MW.toast(error.message, "error");
      } finally {
        MW.setLoading(deleteDiaries, false);
      }
    });
  }

  const deleteAccountForm = document.getElementById("deleteAccountForm");
  if (deleteAccountForm) {
    deleteAccountForm.addEventListener("submit", async (event) => {
      event.preventDefault();
      const password = deleteAccountForm.elements.password.value;
      if (!password) {
        MW.toast("Нууц үгээ оруулна уу.", "error");
        return;
      }
      const confirmed = await MW.confirm({
        title: "Бүртгэлээ устгах уу?",
        message:
          "Бүртгэл, diary, mood, чат, зоос, баатар, өрөө — бүгд бүрмөсөн устана. Буцаах боломжгүй.",
        confirmText: "Устгах",
        danger: true,
      });
      if (!confirmed) return;
      const button = deleteAccountForm.querySelector('[type="submit"]');
      MW.setLoading(button, true);
      try {
        const result = await MW.api("/api/account/delete", {
          method: "POST",
          body: { password },
        });
        MW.toast(result.message, "success");
        setTimeout(() => (window.location.href = result.redirect || "/"), 700);
      } catch (error) {
        MW.toast(error.message, "error");
        MW.setLoading(button, false);
      }
    });
  }
})();
