/**
 * FreelanceHub – jQuery Interactive Behaviors & UI Feedback
 * Implements:
 *  1. Smooth showing and hiding of validation messages
 *  2. Real-time highlighting of invalid/valid fields
 *  3. Smooth form section transitions (step-by-step & expanded modes)
 *  4. Live character counter and progress indicator for Professional Biography
 *  5. Interactive form completion feedback, file upload preview & reset confirmation
 *  6. Submit button loading animation
 */
jQuery(function ($) {
  'use strict';

  var $form = $('#freelancerForm');
  if (!$form.length || !window.FreelanceValidation) {
    return;
  }

  var formEl = $form.get(0);
  var validator = window.FreelanceValidation;
  var currentStep = 1;
  var totalSteps = 4;
  var viewMode = 'steps'; // 'steps' or 'all'

  var $sections = $('.form-section');
  var $stepButtons = $('.stepper-btn');
  var $bioInput = $('#biography');
  var $bioCounter = $('#bioCounter');
  var $bioBar = $('#bioProgressBar');
  var $resumeInput = $('#resume');
  var $dropzone = $('#uploadDropzone');
  var $uploadSelected = $('#uploadSelected');
  var $uploadFileName = $('#uploadFileName');
  var $uploadFileSize = $('#uploadFileSize');
  var $submitBtn = $('#submitBtn');
  var $submitLabel = $('#submitBtnLabel');
  var $clientBanner = $('#clientErrorBanner');
  var $clientErrorList = $('#clientErrorList');
  var $resetConfirm = $('#resetConfirmBar');
  var $progressFill = $('#overallProgressFill');
  var $progressText = $('#overallProgressText');
  var $termsModal = $('#termsModal');

  /* ------------------------------------------------------------------------
     1. Show / Hide Field Validation Messages with Smooth jQuery Transitions
     ------------------------------------------------------------------------ */
  function setFieldError(name, message) {
    var $group = $('[data-field-group="' + name + '"]');
    var $error = $('#error-' + name);
    var $input = $('[name="' + name + '"]');

    if (!$group.length) return;

    if (message) {
      $group.removeClass('is-valid').addClass('is-invalid');
      $input.attr('aria-invalid', 'true');
      $error.text(message).addClass('is-visible');
      if (!$error.is(':visible')) {
        $error.stop(true, true).css('display', 'flex').hide().slideDown(160);
      }
    } else {
      $group.removeClass('is-invalid');
      $input.attr('aria-invalid', 'false');
      if ($error.is(':visible')) {
        $error.stop(true, true).slideUp(140, function () {
          $(this).text('').removeClass('is-visible');
        });
      } else {
        $error.text('').removeClass('is-visible');
      }

      // Highlight valid state for non-empty entered values
      var el = formEl.elements[name];
      if (el) {
        var hasVal =
          el.type === 'checkbox'
            ? el.checked
            : typeof el.value === 'string' && el.value.trim().length > 0;
        if (hasVal && el.type !== 'file') {
          $group.addClass('is-valid');
        } else {
          $group.removeClass('is-valid');
        }
      }
    }
  }

  function showSummaryBanner(errors) {
    var messages = Object.keys(errors).map(function (k) {
      return errors[k];
    });
    $clientErrorList.empty();
    messages.slice(0, 6).forEach(function (msg) {
      $('<li>').text(msg).appendTo($clientErrorList);
    });
    if (messages.length > 6) {
      $('<li>')
        .text('Plus ' + (messages.length - 6) + ' more field(s) highlighted below.')
        .appendTo($clientErrorList);
    }
    $clientBanner.stop(true, true).slideDown(180);
  }

  function hideSummaryBanner() {
    $clientBanner.stop(true, true).slideUp(140);
  }

  /* ------------------------------------------------------------------------
     2. Overall Completion Progress & Stepper Status Feedback
     ------------------------------------------------------------------------ */
  function updateProgress() {
    var trackedRequired = [
      'full_name',
      'email',
      'phone',
      'professional_title',
      'primary_skill',
      'hourly_rate',
      'terms',
    ];
    var completed = 0;

    trackedRequired.forEach(function (name) {
      if (validator.validateField(name, formEl) === '') {
        completed += 1;
      }
    });

    var percent = Math.round((completed / trackedRequired.length) * 100);
    $progressFill.css('width', percent + '%');
    $progressText.text(completed + ' of ' + trackedRequired.length + ' required');

    // Update each section's stepper status label
    for (var s = 1; s <= totalSteps; s++) {
      var $btn = $('.stepper-btn[data-step="' + s + '"]');
      var $meta = $btn.find('.stepper-meta');
      var res = validator.validateSection(s, formEl);
      var hasVisibleError = $('.form-section[data-section="' + s + '"] .field-group.is-invalid').length > 0;

      $btn.toggleClass('has-error', hasVisibleError);
      if (hasVisibleError) {
        $btn.removeClass('is-complete');
        $meta.text('Needs attention');
      } else if (res.valid) {
        $btn.addClass('is-complete');
        $meta.text(s === 4 && !formEl.elements.terms.checked ? 'Almost done' : 'Ready');
      } else {
        $btn.removeClass('is-complete');
        $meta.text($meta.attr('data-default-label') || 'In progress');
      }
    }
  }

  /* ------------------------------------------------------------------------
     3. Smooth Section Navigation (Step-by-Step or All Expanded)
     ------------------------------------------------------------------------ */
  function syncSubmitButtonVisibility() {
    var shouldShowSubmit = viewMode === 'all' || currentStep === totalSteps;
    if (shouldShowSubmit) {
      $submitBtn.show();
    } else {
      $submitBtn.hide();
    }
  }

  function goToStep(stepNumber, options) {
    var opts = options || {};
    var target = Math.max(1, Math.min(totalSteps, Number(stepNumber)));
    currentStep = target;
    syncSubmitButtonVisibility();

    $stepButtons.removeClass('is-active').attr('aria-current', 'false');
    $('.stepper-btn[data-step="' + target + '"]')
      .addClass('is-active')
      .attr('aria-current', 'step');

    if (viewMode === 'steps') {
      var $currentVisible = $sections.filter(':visible');
      var $targetSection = $('.form-section[data-section="' + target + '"]');

      if ($targetSection.is($currentVisible) && $currentVisible.length === 1) {
        if (opts.scroll) {
          scrollToElement($targetSection);
        }
        return;
      }

      $sections.stop(true, true).fadeOut(130).promise().done(function () {
        $targetSection.fadeIn(220, function () {
          if (opts.focusSelector) {
            $(opts.focusSelector).trigger('focus');
          }
        });
      });
    } else {
      $sections.show();
      var $scrollTarget = opts.focusSelector
        ? $(opts.focusSelector)
        : $('.form-section[data-section="' + target + '"]');
      if (opts.scroll !== false) {
        scrollToElement($scrollTarget);
      }
      if (opts.focusSelector) {
        setTimeout(function () {
          $(opts.focusSelector).trigger('focus');
        }, 280);
      }
    }
  }

  function scrollToElement($el) {
    if (!$el.length) return;
    var offsetTop = Math.max(0, $el.offset().top - 92);
    $('html, body').stop(true).animate({ scrollTop: offsetTop }, 280);
  }

  // View mode toggle ("Step-by-step" vs "Show all")
  $('.mode-btn').on('click', function () {
    var mode = $(this).data('mode');
    if (mode === viewMode) return;
    viewMode = mode;

    $('.mode-btn').removeClass('is-active').attr('aria-pressed', 'false');
    $(this).addClass('is-active').attr('aria-pressed', 'true');

    if (viewMode === 'all') {
      $sections.stop(true, true).slideDown(220);
      $('.section-nav-bar').slideUp(160);
    } else {
      $('.section-nav-bar').show();
      $sections.hide();
      $('.form-section[data-section="' + currentStep + '"]')
        .stop(true, true)
        .fadeIn(220);
    }
    syncSubmitButtonVisibility();
  });

  // Left-rail stepper clicks
  $stepButtons.on('click', function () {
    var targetStep = Number($(this).data('step'));
    goToStep(targetStep, { scroll: true });
  });

  // Continue / Back buttons inside sections
  $('.js-next-step').on('click', function () {
    var sec = Number($(this).data('current-step'));
    var sectionCheck = validator.validateSection(sec, formEl);

    if (!sectionCheck.valid) {
      var firstField = null;
      Object.keys(sectionCheck.errors).forEach(function (fieldName) {
        setFieldError(fieldName, sectionCheck.errors[fieldName]);
        if (!firstField) firstField = fieldName;
      });
      showSummaryBanner(sectionCheck.errors);
      updateProgress();
      if (firstField) {
        $('[name="' + firstField + '"]').trigger('focus');
      }
      return;
    }

    hideSummaryBanner();
    goToStep(sec + 1, { scroll: true });
  });

  $('.js-prev-step').on('click', function () {
    var sec = Number($(this).data('current-step'));
    hideSummaryBanner();
    goToStep(sec - 1, { scroll: true });
  });

  // Header nav links smooth anchor navigation
  $('.js-jump-form').on('click', function (e) {
    e.preventDefault();
    scrollToElement($('#registrationSheet'));
  });

  /* ------------------------------------------------------------------------
     4. Real-Time Field Validation & Work Type Tile Selection
     ------------------------------------------------------------------------ */
  $form.on('blur', 'input, select, textarea', function () {
    var name = this.name;
    if (!name || name === 'csrf_token') return;
    if (this.type === 'radio') return;
    var err = validator.validateField(name, formEl);
    setFieldError(name, err);
    updateProgress();
  });

  $form.on('input change', 'input, select, textarea', function () {
    var name = this.name;
    if (!name || name === 'csrf_token') return;

    if (this.type === 'radio' && name === 'work_type') {
      $('.radio-tile').removeClass('is-selected');
      $(this).closest('.radio-tile').addClass('is-selected');
      updateProgress();
      return;
    }

    var $group = $('[data-field-group="' + name + '"]');
    if ($group.hasClass('is-invalid') || this.type === 'checkbox' || this.tagName === 'SELECT') {
      var err = validator.validateField(name, formEl);
      setFieldError(name, err);
    }
    updateProgress();
  });

  /* ------------------------------------------------------------------------
     5. Live Character Counter for Professional Biography
     ------------------------------------------------------------------------ */
  function updateBioCounter() {
    if (!$bioInput.length) return;
    var len = $bioInput.val().length;
    var max = validator.MAX_BIO_LENGTH;
    var pct = Math.min(100, (len / max) * 100);

    $bioCounter.text(len + ' / ' + max);
    $bioBar.css('width', pct + '%');

    var nearLimit = len >= max * 0.85 && len < max;
    var atLimit = len >= max;

    $bioCounter.toggleClass('is-near-limit', nearLimit).toggleClass('is-at-limit', atLimit);
    $bioBar.toggleClass('is-near-limit', nearLimit).toggleClass('is-at-limit', atLimit);
  }

  $bioInput.on('input keyup', updateBioCounter);

  /* ------------------------------------------------------------------------
     6. Resume Upload Interactive Feedback & Drag-and-Drop
     ------------------------------------------------------------------------ */
  function refreshResumePreview() {
    var file = $resumeInput.get(0) && $resumeInput.get(0).files
      ? $resumeInput.get(0).files[0]
      : null;

    if (!file) {
      $uploadSelected.stop(true, true).slideUp(140, function () {
        $(this).removeClass('is-visible');
      });
      setFieldError('resume', '');
      return;
    }

    var err = validator.validateField('resume', formEl);
    if (err) {
      setFieldError('resume', err);
      $uploadSelected.stop(true, true).slideUp(140, function () {
        $(this).removeClass('is-visible');
      });
    } else {
      setFieldError('resume', '');
      $uploadFileName.text(file.name);
      $uploadFileSize.text(validator.formatFileSize(file.size));
      $uploadSelected.stop(true, true).css('display', 'flex').hide().slideDown(160).addClass('is-visible');
    }
  }

  $resumeInput.on('change', refreshResumePreview);

  $('#clearResumeBtn').on('click', function () {
    $resumeInput.val('');
    refreshResumePreview();
  });

  $dropzone.on('dragover dragenter', function (e) {
    e.preventDefault();
    $(this).addClass('is-dragover');
  });

  $dropzone.on('dragleave drop', function (e) {
    e.preventDefault();
    $(this).removeClass('is-dragover');
    if (e.type === 'drop' && e.originalEvent.dataTransfer && e.originalEvent.dataTransfer.files.length) {
      $resumeInput.get(0).files = e.originalEvent.dataTransfer.files;
      refreshResumePreview();
    }
  });

  /* ------------------------------------------------------------------------
     7. Inline Reset Confirmation (No browser alert/confirm dialogs)
     ------------------------------------------------------------------------ */
  $('#resetTriggerBtn').on('click', function () {
    $resetConfirm.stop(true, true).css('display', 'flex').hide().slideDown(180);
  });

  $('#cancelResetBtn').on('click', function () {
    $resetConfirm.stop(true, true).slideUp(150);
  });

  $('#confirmResetBtn').on('click', function () {
    formEl.reset();
    // Clear explicitly preserved server values too
    $form.find('input[type="text"], input[type="email"], input[type="tel"], input[type="url"], input[type="number"], input[type="date"], textarea').val('');
    $form.find('select').prop('selectedIndex', 0);
    $form.find('input[type="checkbox"]').prop('checked', false);
    $form.find('input[name="work_type"][value="Remote"]').prop('checked', true);
    $('.radio-tile').removeClass('is-selected');
    $('input[name="work_type"]:checked').closest('.radio-tile').addClass('is-selected');

    $('.field-group').removeClass('is-invalid is-valid');
    $('.field-error').hide().text('').removeClass('is-visible');
    $resetConfirm.stop(true, true).slideUp(150);
    hideSummaryBanner();
    $('#serverErrorBanner').slideUp(150);
    refreshResumePreview();
    updateBioCounter();
    updateProgress();
    goToStep(1, { scroll: true });
  });

  /* ------------------------------------------------------------------------
     8. Terms & Conditions Modal Dialog
     ------------------------------------------------------------------------ */
  function openTermsModal() {
    $termsModal.fadeIn(180).addClass('is-open').attr('aria-hidden', 'false');
    $('#closeTermsModal').trigger('focus');
  }

  function closeTermsModal() {
    $termsModal.fadeOut(150, function () {
      $(this).removeClass('is-open').attr('aria-hidden', 'true');
    });
  }

  $('#openTermsBtn').on('click', openTermsModal);
  $('#closeTermsModal, #dismissTermsBtn').on('click', closeTermsModal);
  $('#acceptTermsBtn').on('click', function () {
    $('#terms').prop('checked', true).trigger('change');
    closeTermsModal();
  });

  $termsModal.on('click', function (e) {
    if (e.target === this) {
      closeTermsModal();
    }
  });

  $(document).on('keydown', function (e) {
    if (e.key === 'Escape' && $termsModal.hasClass('is-open')) {
      closeTermsModal();
    }
  });

  /* ------------------------------------------------------------------------
     9. Full Form Submission & Loading Animation
     ------------------------------------------------------------------------ */
  $form.on('submit', function (e) {
    var result = validator.validateAll(formEl);

    if (!result.valid) {
      e.preventDefault();
      Object.keys(validator.FIELD_SECTIONS).forEach(function (fieldName) {
        setFieldError(fieldName, result.errors[fieldName] || '');
      });
      showSummaryBanner(result.errors);
      updateProgress();

      var focusTarget = result.firstInvalidField
        ? '[name="' + result.firstInvalidField + '"]'
        : null;
      goToStep(result.firstInvalidSection || 1, {
        scroll: true,
        focusSelector: focusTarget,
      });
      return false;
    }

    // Valid submission: activate loading animation on Submit button
    hideSummaryBanner();
    $submitBtn.addClass('is-loading').prop('disabled', true);
    $submitLabel.text('Submitting profile...');
    return true;
  });

  /* ------------------------------------------------------------------------
     10. Initialization on Page Load
     ------------------------------------------------------------------------ */
  // Preserve active radio tile visual state on reload / server error redirect
  $('input[name="work_type"]:checked').closest('.radio-tile').addClass('is-selected');

  // If server returned errors on any section, reveal the first section with an error
  var $firstServerError = $('.field-group.is-invalid').first();
  if ($firstServerError.length) {
    var errSection = Number($firstServerError.closest('.form-section').data('section')) || 1;
    currentStep = errSection;
    $sections.hide();
    $('.form-section[data-section="' + currentStep + '"]').show();
    $stepButtons.removeClass('is-active').attr('aria-current', 'false');
    $('.stepper-btn[data-step="' + currentStep + '"]').addClass('is-active').attr('aria-current', 'step');
  } else {
    $sections.hide();
    $('.form-section[data-section="1"]').show();
  }

  syncSubmitButtonVisibility();
  updateBioCounter();
  updateProgress();
});
