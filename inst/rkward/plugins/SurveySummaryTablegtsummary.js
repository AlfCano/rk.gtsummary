// this code was generated using the rkwarddev package.
// perhaps don't make changes here, but in the rkwarddev script instead!



function preprocess(is_preview){
	// add requirements etc. here
	echo("require(gtsummary)\n");	echo("require(survey)\n");
}

function calculate(is_preview){
	// read in variables from dialog


	// the R code to be evaluated

    var svy_object = getValue("var_svy_data");
    if(!svy_object) return;

    // ---> AGREGAR ESTAS LÍNEAS <---

    var subset_cond = getValue("inp_svy_filter");
    if(subset_cond) {
        svy_object = "subset(" + svy_object + ", " + subset_cond + ")";
    }

    // -----------------------------

    if(getValue("cbox_svy_lonely_psu") == "1"){
      echo("options(survey.lonely.psu = \"adjust\")\n\n");
    }

    var journal = getValue("drp_journal");
    var compact = getValue("cbox_compact");
    var printer = getValue("drp_printer");
    var lang = getValue("drp_lang");
    var dec_mark = getValue("inp_dec_mark");
    var big_mark = getValue("inp_big_mark");
    var convert_save = getValue("drp_save_conversion");

    if(journal && journal != "none") { echo("gtsummary::theme_gtsummary_journal(journal = \"" + journal + "\");\n"); }
    if(compact == "1") { echo("gtsummary::theme_gtsummary_compact();\n"); }
    if(printer && printer != "none") { echo("gtsummary::theme_gtsummary_printer(print_engine = \"" + printer + "\");\n"); }

    var lang_opts = new Array();
    if(lang) { lang_opts.push("language = \"" + lang + "\""); }
    if(dec_mark) { lang_opts.push("decimal.mark = \"" + dec_mark + "\""); }
    if(big_mark) { lang_opts.push("big.mark = \"" + big_mark + "\""); }
    if(lang_opts.length > 0) { echo("gtsummary::theme_gtsummary_language(" + lang_opts.join(", ") + ");\n"); }

    var strata_var_full = getValue("var_svy_strata");
    var include_vars_full = getValue("var_svy_include");
    var by_var_full = getValue("var_svy_by");

    // Statistics logic injected here
    
    var stat_mode = getValue("rad_stat_mode");
    var statistic_arg = "";

    if (stat_mode == "custom") {
        var raw_cust = getValue("inp_statistic_custom");
        if(raw_cust) statistic_arg = "statistic = " + raw_cust;
    } else {
        var cont_style = getValue("drp_stat_cont");
        var cat_style = getValue("drp_stat_cat");
        var cont_str = "";
        var cat_str = "";

        // Continuous logic
        if (cont_style == "median_iqr")   cont_str = "{median} ({p25}, {p75})";
        if (cont_style == "median_range") cont_str = "{median} ({min}, {max})";
        if (cont_style == "mean_sd")      cont_str = "{mean} ({sd})";
        if (cont_style == "mean_pm_sd")   cont_str = "{mean} ± {sd}"; // Unicode Plus-Minus
        if (cont_style == "mean_ci")      cont_str = "{mean} ({conf.low}, {conf.high})";
        if (cont_style == "min_max")      cont_str = "{min} - {max}";

        // Categorical logic
        if (cat_style == "n_p")     cat_str = "{n} ({p}%)";
        if (cat_style == "n_N_p")   cat_str = "{n} / {N} ({p}%)";
        if (cat_style == "n")       cat_str = "{n}";
        if (cat_style == "p")       cat_str = "{p}%";

        if(cont_str && cat_str) {
            statistic_arg = "statistic = list(all_continuous() ~ \"" + cont_str + "\", all_categorical() ~ \"" + cat_str + "\")";
        }
    }
  

    var digits = getValue("inp_digits");
    var type = getValue("inp_type");
    var use_rk_labels = getValue("cbox_use_rk_labels");
    var custom_label = getValue("inp_label");
    var missing = getValue("drp_missing");
    var missing_text = getValue("inp_missing_text");
    var percent = getValue("drp_percent");

    function getColumnName(fullName) {
        if (!fullName) return "";
        var lastBracketPos = fullName.lastIndexOf("[[");
        if (lastBracketPos > -1) {
            var lastPart = fullName.substring(lastBracketPos);
            return lastPart.match(/\[\[\"(.*?)\"\]\]/)[1];
        } else if (fullName.indexOf("$") > -1) {
            return fullName.substring(fullName.lastIndexOf("$") + 1);
        } else {
            return fullName;
        }
    }

    var options = new Array();
    var include_array = include_vars_full.split(/\s+/).filter(function(n){ return n != "" });
    if(include_array.length > 0){
        var include_names = include_array.map(function(item) { return getColumnName(item); });
        options.push("include = c(" + include_names.map(function(s) { return "\"" + s + "\""; }).join(", ") + ")");
    }

    if(use_rk_labels == "1" && include_array.length > 0) {
        var label_formulas = include_array.map(function(item) {
            var colName = getColumnName(item);
            return colName + " ~ rk.get.label(" + item + ")";
        });
        options.push("label = list(" + label_formulas.join(", ") + ")");
    } else if (custom_label) {
        options.push("label = " + custom_label);
    }

    if(by_var_full){ options.push("by = \"" + getColumnName(by_var_full) + "\""); }

    // Use the variable generated by js_stats_builder
    if(statistic_arg){ options.push(statistic_arg); }

    if(digits){ options.push("digits = " + digits); }
    if(type){ options.push("type = " + type); }
    if(missing){ options.push("missing = \"" + missing + "\""); }
    if(missing_text){ options.push("missing_text = \"" + missing_text + "\""); }
    if(percent){ options.push("percent = \"" + percent + "\""); }

    // Construct the conversion pipe suffix if needed
    var conversion_suffix = "";
    if(convert_save == "gt") conversion_suffix = " %>% gtsummary::as_gt()";
    if(convert_save == "flextable") conversion_suffix = " %>% gtsummary::as_flex_table()";
    if(convert_save == "huxtable") conversion_suffix = " %>% gtsummary::as_hux_table()";

    if(strata_var_full) {
      var strata_var = getColumnName(strata_var_full);
      var inner_call = ".x %>% gtsummary::tbl_svysummary(" + options.join(", ") + ")";
      var final_call = svy_object + " %>% gtsummary::tbl_strata(strata = \"" + strata_var + "\", .tbl_fun = ~ " + inner_call + ")";
      // Strict assignment to initial object name
      echo("svy_gtsummary_result <- " + final_call + conversion_suffix + ";\n");
    } else {
      options.unshift("data = " + svy_object);
      echo("svy_gtsummary_result <- gtsummary::tbl_svysummary(" + options.join(", ") + ")" + conversion_suffix + ";\n");
    }
    
}

function printout(is_preview){
	// printout the results
	new Header(i18n("Survey Summary Table (gtsummary) results")).print();

    echo("rk.header(\"Survey Summary Table (gtsummary::tbl_svysummary)\", level=3);\n");
    echo("print(svy_gtsummary_result);\n");
    if(getValue("sav_svy_result.active")){
      echo("rk.print(paste(\"Object svy_gtsummary_result saved.\"))\n");
    }

	//// save result object
	// read in saveobject variables
	var savSvyResult = getValue("sav_svy_result");
	var savSvyResultActive = getValue("sav_svy_result.active");
	var savSvyResultParent = getValue("sav_svy_result.parent");
	// assign object to chosen environment
	if(savSvyResultActive) {
		echo(".GlobalEnv$" + savSvyResult + " <- svy_gtsummary_result\n");
	}

}

