(() => {
	const primary = document.querySelector("#route-id");
	const alternatives = [...document.querySelectorAll('input[name="alternate_route_id"]')];
	if (!primary || alternatives.length === 0) return;

	function updateOptions() {
		for (const option of alternatives) {
			const isPrimary = option.value === primary.value;
			if (isPrimary) option.checked = false;
			option.disabled = isPrimary;
		}
	}

	primary.addEventListener("change", updateOptions);
	updateOptions();
})();
